<?php
declare(strict_types=1);
require dirname(__DIR__) . '/config.php';
session_start();
header('Content-Type: application/json; charset=utf-8');
function admin_json(array $d,int $s=200): never { http_response_code($s); echo json_encode($d,JSON_UNESCAPED_UNICODE); exit; }
if (empty($_SESSION['admin_id'])) admin_json(['success'=>false,'message'=>'Please sign in again.'],401);
if ($_SERVER['REQUEST_METHOD'] === 'POST') { $sent = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? ''; if (empty($_SESSION['csrf_token']) || !hash_equals($_SESSION['csrf_token'], $sent)) admin_json(['success'=>false,'message'=>'Security token expired. Refresh the page.'],403); }
$pdo=db();
ensure_customer_reviews($pdo);
$pdo->exec("UPDATE customers SET points=200 WHERE points>200");
$pdo->exec("CREATE TABLE IF NOT EXISTS reward_claims (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, customer_id BIGINT UNSIGNED NOT NULL, status ENUM('Pending','Redeemed') NOT NULL DEFAULT 'Pending', points_at_claim INT UNSIGNED NOT NULL DEFAULT 200, requested_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, redeemed_at DATETIME NULL, redeemed_by BIGINT UNSIGNED NULL, CONSTRAINT fk_reward_claim_customer FOREIGN KEY(customer_id) REFERENCES customers(id), INDEX idx_reward_claim_status(status,requested_at)) ENGINE=InnoDB");
$method=$_SERVER['REQUEST_METHOD']; $data=request_data(); $action=$_GET['action']??'';
try {
 if ($method==='GET' && $action==='dashboard') {
  $stats=$pdo->query("SELECT (SELECT COUNT(*) FROM orders) orders_count,(SELECT COALESCE(SUM(total),0) FROM orders WHERE status='Completed') sales_total,(SELECT COUNT(*) FROM customers) customers_count,(SELECT COUNT(*) FROM bookings WHERE status='Pending') pending_bookings")->fetch();
  $orders=$pdo->query("SELECT o.id,o.order_number,o.total,o.status,o.created_at,c.name customer_name,c.phone,GROUP_CONCAT(CONCAT(oi.product_name,' × ',oi.quantity) SEPARATOR ', ') items FROM orders o JOIN customers c ON c.id=o.customer_id JOIN order_items oi ON oi.order_id=o.id GROUP BY o.id ORDER BY o.created_at DESC LIMIT 100")->fetchAll();
  $bookings=$pdo->query('SELECT b.id,b.booking_code,b.booking_date,b.booking_time,b.guests,b.notes,b.status,b.created_at,c.name customer_name,c.phone FROM bookings b JOIN customers c ON c.id=b.customer_id ORDER BY b.created_at DESC LIMIT 100')->fetchAll();
  $products=$pdo->query('SELECT id,slug,name,description,category,price,image_class,tag,is_active FROM products ORDER BY category,name')->fetchAll();
  $customers=$pdo->query('SELECT c.id,c.name,c.phone,c.points,c.created_at,COUNT(DISTINCT o.id) orders_count FROM customers c LEFT JOIN orders o ON o.customer_id=c.id GROUP BY c.id ORDER BY c.created_at DESC LIMIT 200')->fetchAll();
  $reviews=$pdo->query('SELECT id,reviewer_name,rating,review_text,is_visible,created_at FROM customer_reviews ORDER BY created_at DESC LIMIT 300')->fetchAll();
  $claims=$pdo->query("SELECT rc.id,rc.status,rc.points_at_claim,rc.requested_at,c.name,c.phone,c.points FROM reward_claims rc JOIN customers c ON c.id=rc.customer_id ORDER BY (rc.status='Pending') DESC,rc.requested_at DESC LIMIT 200")->fetchAll();
  admin_json(['success'=>true,'stats'=>$stats,'orders'=>$orders,'bookings'=>$bookings,'products'=>$products,'customers'=>$customers,'reviews'=>$reviews,'claims'=>$claims]);
 }
 if ($method==='POST' && $action==='order-status') {
  $id=filter_var($data['id']??null,FILTER_VALIDATE_INT); $status=$data['status']??'';
  if (!$id || !in_array($status,['Completed','Rejected'],true)) admin_json(['success'=>false,'message'=>'Invalid order update.'],422);
  $pdo->beginTransaction();
  $q=$pdo->prepare('SELECT id,customer_id,status,points_awarded FROM orders WHERE id=? FOR UPDATE');$q->execute([$id]);$order=$q->fetch();
  if(!$order) throw new RuntimeException('Order not found.');
  if($order['status']==='Pending') {
   $u=$pdo->prepare('UPDATE orders SET status=? WHERE id=?');$u->execute([$status,$id]);
   if($status==='Completed' && (int)$order['points_awarded']===0) {
    $p=$pdo->prepare('SELECT COUNT(*) FROM order_items WHERE order_id=?');$p->execute([$id]);
    $hasItems=(int)$p->fetchColumn()>0;
    $customerQ=$pdo->prepare('SELECT points FROM customers WHERE id=? FOR UPDATE');$customerQ->execute([$order['customer_id']]);
    $currentPoints=min(200,(int)$customerQ->fetchColumn());
    $points=$hasItems?max(0,min(25,200-$currentPoints)):0;
    if($points>0){
     $pdo->prepare('UPDATE customers SET points=LEAST(200,points+?) WHERE id=?')->execute([$points,$order['customer_id']]);
     $pdo->prepare('INSERT INTO rewards_transactions(customer_id,order_id,points,description) VALUES(?,?,?,?)')->execute([$order['customer_id'],$id,$points,'Points for completed order (25 per order, capped at 200)']);
    }
    $pdo->prepare('UPDATE orders SET points_awarded=?,points_awarded_at=NOW() WHERE id=?')->execute([$points,$id]);
   }
  }
  $pdo->commit();admin_json(['success'=>true,'message'=>'Order updated.']);
 }
 if ($method==='POST' && $action==='redeem-reward') {
  $id=filter_var($data['id']??null,FILTER_VALIDATE_INT); if(!$id) admin_json(['success'=>false,'message'=>'Invalid reward request.'],422);
  $pdo->beginTransaction();
  $q=$pdo->prepare("SELECT rc.id,rc.customer_id,rc.status,c.points FROM reward_claims rc JOIN customers c ON c.id=rc.customer_id WHERE rc.id=? FOR UPDATE");$q->execute([$id]);$claim=$q->fetch();
  if(!$claim||$claim['status']!=='Pending') throw new RuntimeException('This reward request is no longer pending.');
  if((int)$claim['points']<200) throw new RuntimeException('Customer no longer has enough points.');
  $pdo->prepare('UPDATE customers SET points=0 WHERE id=?')->execute([$claim['customer_id']]);
  $pdo->prepare("UPDATE reward_claims SET status='Redeemed',redeemed_at=NOW(),redeemed_by=? WHERE id=?")->execute([$_SESSION['admin_id'],$id]);
  $pdo->commit(); admin_json(['success'=>true,'message'=>'Reward confirmed and customer points reset to zero.']);
 }
 if ($method==='POST' && $action==='delete-review') {
  $id=filter_var($data['id']??null,FILTER_VALIDATE_INT);
  if(!$id) admin_json(['success'=>false,'message'=>'Invalid review.'],422);
  $q=$pdo->prepare('DELETE FROM customer_reviews WHERE id=?');$q->execute([$id]);
  if(!$q->rowCount()) admin_json(['success'=>false,'message'=>'Review not found.'],404);
  admin_json(['success'=>true,'message'=>'Review permanently deleted.']);
 }
 if ($method==='POST' && $action==='review-visibility') {
  $id=filter_var($data['id']??null,FILTER_VALIDATE_INT);
  $visible=filter_var($data['visible']??null,FILTER_VALIDATE_INT);
  if(!$id||!in_array($visible,[0,1],true)) admin_json(['success'=>false,'message'=>'Invalid review visibility update.'],422);
  $q=$pdo->prepare('UPDATE customer_reviews SET is_visible=? WHERE id=?');$q->execute([$visible,$id]);
  admin_json(['success'=>true,'message'=>$visible?'Review is visible on the website.':'Review hidden from the website.']);
 }
 if ($method==='POST' && $action==='booking-status') {
  $id=filter_var($data['id']??null,FILTER_VALIDATE_INT);$status=$data['status']??'';
  if(!$id||!in_array($status,['Completed','Rejected'],true)) admin_json(['success'=>false,'message'=>'Invalid booking update.'],422);
  $s=$pdo->prepare("UPDATE bookings SET status=? WHERE id=? AND status='Pending'");$s->execute([$status,$id]);admin_json(['success'=>true,'message'=>'Booking updated.']);
 }
 if ($method==='POST' && $action==='save-product') {
  $id=filter_var($data['id']??null,FILTER_VALIDATE_INT)?:null;
  $slug=strtolower(trim((string)($data['slug']??'')));$name=trim((string)($data['name']??''));$description=trim((string)($data['description']??''));$category=$data['category']??'';$price=filter_var($data['price']??null,FILTER_VALIDATE_FLOAT);$image=trim((string)($data['image_class']??''));$tag=trim((string)($data['tag']??''));
  if(!preg_match('/^[a-z0-9-]{2,100}$/',$slug)||$name===''||mb_strlen($name)>150||!in_array($category,['hot','cold','dessert'],true)||$price===false||$price<0||$price>100000||!preg_match('/^[a-zA-Z0-9_-]{0,120}$/',$image)) admin_json(['success'=>false,'message'=>'Check product fields.'],422);
  if($id){
   $exists=$pdo->prepare('SELECT id FROM products WHERE id=?');$exists->execute([$id]);
   if(!$exists->fetchColumn()) admin_json(['success'=>false,'message'=>'Product not found. Refresh the dashboard and try again.'],404);
   $s=$pdo->prepare('UPDATE products SET slug=?,name=?,description=?,category=?,price=?,image_class=?,tag=? WHERE id=?');
   $s->execute([$slug,$name,$description,$category,$price,$image,$tag?:null,$id]);
  } else {
   $s=$pdo->prepare('INSERT INTO products(slug,name,description,category,price,image_class,tag) VALUES(?,?,?,?,?,?,?)');
   $s->execute([$slug,$name,$description,$category,$price,$image,$tag?:null]);
  }
  admin_json(['success'=>true,'message'=>'Product saved.']);
 }
 if($method==='POST'&&$action==='delete-product'){
  $id=filter_var($data['id']??null,FILTER_VALIDATE_INT);
  if(!$id)admin_json(['success'=>false,'message'=>'Invalid product.'],422);
  $check=$pdo->prepare('SELECT id FROM products WHERE id=?');$check->execute([$id]);
  if(!$check->fetchColumn())admin_json(['success'=>false,'message'=>'Product not found.'],404);
  $delete=$pdo->prepare('DELETE FROM products WHERE id=?');$delete->execute([$id]);
  if(!$delete->rowCount())admin_json(['success'=>false,'message'=>'Product could not be deleted.'],409);
  admin_json(['success'=>true,'message'=>'Product permanently deleted.']);
 }
 if($method==='POST'&&$action==='product-availability'){$id=filter_var($data['id']??null,FILTER_VALIDATE_INT);$active=filter_var($data['active']??null,FILTER_VALIDATE_INT);if(!$id||!in_array($active,[0,1],true))admin_json(['success'=>false,'message'=>'Invalid product availability update.'],422);$s=$pdo->prepare('UPDATE products SET is_active=? WHERE id=?');$s->execute([$active,$id]);if(!$s->rowCount()){$check=$pdo->prepare('SELECT id FROM products WHERE id=?');$check->execute([$id]);if(!$check->fetchColumn())admin_json(['success'=>false,'message'=>'Product not found.'],404);}admin_json(['success'=>true,'message'=>$active?'Product is available.':'Product is unavailable.']);}
 admin_json(['success'=>false,'message'=>'Unknown action.'],404);
} catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();error_log($e->getMessage());admin_json(['success'=>false,'message'=>'Could not complete the action.'],500);}
