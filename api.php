<?php
declare(strict_types=1);
require __DIR__ . '/config.php';

try {
    $pdo = db();
    // Safe, additive tables: existing customer/order data is never replaced.
    ensure_customer_reviews($pdo);
    $pdo->exec("UPDATE customers SET points=200 WHERE points>200");
    $pdo->exec("CREATE TABLE IF NOT EXISTS reward_claims (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, customer_id BIGINT UNSIGNED NOT NULL, status ENUM('Pending','Redeemed') NOT NULL DEFAULT 'Pending', points_at_claim INT UNSIGNED NOT NULL DEFAULT 200, requested_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, redeemed_at DATETIME NULL, redeemed_by BIGINT UNSIGNED NULL, CONSTRAINT fk_reward_claim_customer FOREIGN KEY(customer_id) REFERENCES customers(id), INDEX idx_reward_claim_status(status,requested_at)) ENGINE=InnoDB");
    $action = $_GET['action'] ?? '';
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'products') {
        $rows = $pdo->query('SELECT slug AS id, name, description, category, price, image_class AS image, tag, CAST(is_active AS UNSIGNED) AS is_active FROM products ORDER BY FIELD(category,"hot","cold","dessert"), name')->fetchAll();
        json_response(['success' => true, 'products' => $rows]);
    }
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'reviews') {
        $rows = $pdo->query('SELECT reviewer_name AS reviewer,rating,review_text AS review,created_at FROM customer_reviews WHERE is_visible=1 ORDER BY created_at DESC LIMIT 30')->fetchAll();
        json_response(['success'=>true,'reviews'=>$rows]);
    }
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'reward-info') {
        $token = (string)($_GET['token'] ?? '');
        if (!preg_match('/^[a-f0-9]{64}$/', $token)) json_response(['success'=>false,'message'=>'Invalid customer session.'],400);
        $q=$pdo->prepare('SELECT c.id,c.name,c.phone,LEAST(c.points,200) AS points FROM orders o JOIN customers c ON c.id=o.customer_id WHERE o.tracking_token=? LIMIT 1');
        $q->execute([$token]); $customer=$q->fetch();
        if(!$customer) json_response(['success'=>false,'message'=>'Customer not found.'],404);
        $claim=$pdo->prepare("SELECT id,status,requested_at FROM reward_claims WHERE customer_id=? AND status='Pending' ORDER BY id DESC LIMIT 1");
        $claim->execute([$customer['id']]);
        json_response(['success'=>true,'customer'=>$customer,'claim'=>$claim->fetch() ?: null]);
    }
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'order-status') {
        $token = (string)($_GET['token'] ?? '');
        if (!preg_match('/^[a-f0-9]{64}$/', $token)) json_response(['success'=>false,'message'=>'Invalid tracking token.'], 400);
        $stmt = $pdo->prepare('SELECT o.order_number, o.status, o.points_awarded, c.points AS points_balance FROM orders o JOIN customers c ON c.id=o.customer_id WHERE o.tracking_token=? LIMIT 1');
        $stmt->execute([$token]);
        $order = $stmt->fetch();
        if (!$order) json_response(['success'=>false,'message'=>'Order not found.'], 404);
        json_response(['success'=>true,'order'=>$order]);
    }
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') json_response(['success'=>false,'message'=>'Method not allowed.'], 405);
    $data = request_data();

    if ($action === 'create-review') {
        $reviewer=trim((string)($data['reviewer']??''));
        $review=trim((string)($data['review']??''));
        $rating=filter_var($data['rating']??null,FILTER_VALIDATE_INT,['options'=>['min_range'=>1,'max_range'=>5]]);
        if(mb_strlen($reviewer)<2||mb_strlen($reviewer)>120||mb_strlen($review)<8||mb_strlen($review)>3000||!$rating) throw new InvalidArgumentException('Please enter a valid name, rating and review.');
        $q=$pdo->prepare('INSERT INTO customer_reviews(reviewer_name,rating,review_text) VALUES(?,?,?)');
        $q->execute([$reviewer,$rating,$review]);
        json_response(['success'=>true,'message'=>'Review saved.']);
    }
    if ($action === 'reward-claim') {
        $token=(string)($data['token']??'');
        if(!preg_match('/^[a-f0-9]{64}$/',$token)) throw new InvalidArgumentException('Customer session is missing. Please place an order first.');
        $pdo->beginTransaction();
        $q=$pdo->prepare('SELECT c.id,c.name,c.phone,LEAST(c.points,200) AS points FROM orders o JOIN customers c ON c.id=o.customer_id WHERE o.tracking_token=? LIMIT 1 FOR UPDATE');
        $q->execute([$token]); $customer=$q->fetch();
        if(!$customer) throw new InvalidArgumentException('Customer not found.');
        if((int)$customer['points']<200) throw new InvalidArgumentException('You need 200 points to request the reward.');
        $pending=$pdo->prepare("SELECT id FROM reward_claims WHERE customer_id=? AND status='Pending' LIMIT 1");
        $pending->execute([$customer['id']]); $claimId=$pending->fetchColumn();
        if(!$claimId){$add=$pdo->prepare('INSERT INTO reward_claims(customer_id,points_at_claim) VALUES(?,?)');$add->execute([$customer['id'],(int)$customer['points']]);$claimId=(int)$pdo->lastInsertId();}
        $pdo->commit();
        json_response(['success'=>true,'message'=>'Reward request sent to the café team.','claim_id'=>(int)$claimId,'customer'=>$customer]);
    }

    if ($action === 'create-order') {
        $name = trim((string)($data['name'] ?? 'Customer'));
        $phone = clean_phone($data['phone'] ?? '');
        $items = $data['items'] ?? [];
        if ($name === '' || mb_strlen($name) > 120 || !is_array($items) || count($items) < 1 || count($items) > 50) throw new InvalidArgumentException('Please provide valid customer and order details.');
        $pdo->beginTransaction();
        $cid = customer_id($pdo, $name, $phone);
        $lookup = $pdo->prepare('SELECT id, slug, name, category, price FROM products WHERE slug=? AND is_active=1');
        $total = 0.0; $cleanItems = [];
        foreach ($items as $item) {
            $slug = (string)($item['productId'] ?? '');
            $qty = filter_var($item['quantity'] ?? null, FILTER_VALIDATE_INT, ['options'=>['min_range'=>1,'max_range'=>20]]);
            if (!$qty) throw new InvalidArgumentException('Invalid product quantity.');
            $lookup->execute([$slug]); $product = $lookup->fetch();
            if (!$product) throw new InvalidArgumentException('A selected product is unavailable.');
            $sizeExtra = ($product['category'] !== 'dessert' && (string)($item['size'] ?? '') === 'Large') ? 4.0 : 0.0;
            $unit = (float)$product['price'] + $sizeExtra;
            $total += $unit * $qty;
            $cleanItems[] = ['product'=>$product,'unit'=>$unit,'quantity'=>$qty,'milk'=>substr(trim((string)($item['milk'] ?? '')),0,50),'sugar'=>substr(trim((string)($item['sugar'] ?? '')),0,30),'size'=>substr(trim((string)($item['size'] ?? 'Regular')),0,30)];
        }
        $token = bin2hex(random_bytes(32));
        $number = 'MHL-' . date('ymd') . '-' . strtoupper(bin2hex(random_bytes(3)));
        $insert = $pdo->prepare('INSERT INTO orders(order_number,tracking_token,customer_id,total) VALUES(?,?,?,?)');
        $insert->execute([$number,$token,$cid,$total]);
        $orderId = (int)$pdo->lastInsertId();
        $line = $pdo->prepare('INSERT INTO order_items(order_id,product_id,product_name,category,unit_price,quantity,milk,sugar,size_label) VALUES(?,?,?,?,?,?,?,?,?)');
        foreach ($cleanItems as $item) {
            $p=$item['product'];
            $line->execute([$orderId,$p['id'],$p['name'],$p['category'],$item['unit'],$item['quantity'],$item['milk'],$item['sugar'],$item['size']]);
        }
        $pdo->commit();
        json_response(['success'=>true,'order'=>['number'=>$number,'token'=>$token,'status'=>'Pending','total'=>round($total,2)]], 201);
    }

    if ($action === 'create-booking') {
        $name = trim((string)($data['name'] ?? ''));
        $phone = clean_phone($data['phone'] ?? '');
        $date = (string)($data['date'] ?? ''); $time = (string)($data['time'] ?? '');
        $guests = filter_var($data['guests'] ?? null, FILTER_VALIDATE_INT, ['options'=>['min_range'=>1,'max_range'=>8]]);
        if (mb_strlen($name) < 2 || mb_strlen($name) > 120 || !$guests || !preg_match('/^\d{4}-\d{2}-\d{2}$/',$date) || !preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/',$time)) throw new InvalidArgumentException('Please provide valid booking details.');
        $requested = DateTimeImmutable::createFromFormat('!Y-m-d H:i', $date . ' ' . $time, new DateTimeZone('Asia/Riyadh'));
        $dateErrors = DateTimeImmutable::getLastErrors();
        if (!$requested || ($dateErrors && ($dateErrors['warning_count'] || $dateErrors['error_count'])) || $requested->format('Y-m-d H:i') !== $date . ' ' . $time) throw new InvalidArgumentException('Choose a valid booking date and time.');
        $now = new DateTimeImmutable('now', new DateTimeZone('Asia/Riyadh'));
        if ($requested <= $now || $time < '09:00' || $time > '23:00') throw new InvalidArgumentException('Choose a future date and a time between 9 AM and 11 PM.');
        $pdo->beginTransaction();
        $cid = customer_id($pdo,$name,$phone);
        $code = 'MHL-' . strtoupper(bin2hex(random_bytes(4)));
        $stmt = $pdo->prepare('INSERT INTO bookings(booking_code,customer_id,booking_date,booking_time,guests,notes) VALUES(?,?,?,?,?,?)');
        $stmt->execute([$code,$cid,$date,$time,$guests,substr(trim((string)($data['notes'] ?? '')),0,1000)]);
        $pdo->commit();
        json_response(['success'=>true,'booking'=>['code'=>$code,'status'=>'Pending']],201);
    }
    json_response(['success'=>false,'message'=>'Unknown action.'],404);
} catch (InvalidArgumentException $e) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    json_response(['success'=>false,'message'=>$e->getMessage()],422);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    error_log($e->getMessage());
    json_response(['success'=>false,'message'=>'A server error occurred. Check the PHP error log.'],500);
}
