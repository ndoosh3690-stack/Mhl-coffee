<?php
declare(strict_types=1);
require dirname(__DIR__) . '/config.php';
session_start();
if (empty($_SESSION['csrf_token'])) $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
$error='';
if(isset($_GET['logout'])){session_destroy();header('Location: index.php');exit;}
if($_SERVER['REQUEST_METHOD']==='POST'&&isset($_POST['username'],$_POST['password'])){
 try{$q=db()->prepare('SELECT id,username,password_hash FROM admin_users WHERE username=? LIMIT 1');$q->execute([trim($_POST['username'])]);$u=$q->fetch();if($u&&password_verify($_POST['password'],$u['password_hash'])){session_regenerate_id(true);$_SESSION['admin_id']=$u['id'];$_SESSION['admin_name']=$u['username'];header('Location: index.php');exit;}$error='Incorrect username or password.';}catch(Throwable $e){$error='Database connection failed. Import database.sql first.';}
}
$logged=!empty($_SESSION['admin_id']);
?><!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MHL Admin</title><link rel="stylesheet" href="admin.css"></head><body>
<?php if(!$logged): ?><main class="login"><form method="post"><div class="brand">MHL <span>COFFEE</span></div><h1>Admin sign in</h1><p>Manage orders, bookings, products and customers.</p><?php if($error): ?><div class="notice"><?=htmlspecialchars($error,ENT_QUOTES,'UTF-8')?></div><?php endif; ?><label>Username<input name="username" required autocomplete="username"></label><label>Password<input type="password" name="password" required autocomplete="current-password"></label><button>Sign in</button><small>First time? Run <a href="setup.php">admin setup</a>.</small></form></main>
<?php else: ?><header><div class="brand">MHL <span>ADMIN</span></div><div>Welcome, <?=htmlspecialchars((string)$_SESSION['admin_name'],ENT_QUOTES,'UTF-8')?> · <a href="?logout=1">Sign out</a></div></header><main class="wrap"><h1>Dashboard</h1><div id="notice" class="notice" hidden></div><section id="stats" class="stats"></section><nav class="tabs"><button data-tab="orders" class="active">Orders</button><button data-tab="bookings">Bookings</button><button data-tab="products">Products</button><button data-tab="customers">Customers</button><button data-tab="reviews">Reviews</button><button data-tab="rewards">Rewards</button></nav><section id="orders" class="panel active"><h2>Orders</h2><div id="orders-table"></div></section><section id="bookings" class="panel"><h2>Table bookings</h2><div id="bookings-table"></div></section><section id="products" class="panel"><div class="panel-head"><h2>Menu products</h2><button id="new-product">Add product</button></div><form id="product-form" class="product-form" hidden><input type="hidden" name="id"><label>Slug<input name="slug" required pattern="[a-z0-9-]+"></label><label>Name<input name="name" required></label><label>Description<input name="description"></label><label>Category<select name="category"><option value="hot">Hot</option><option value="cold">Cold</option><option value="dessert">Desserts</option></select></label><label>Price (SAR)<input name="price" type="number" min="0" step="0.01" required></label><label>Image CSS class<input name="image_class"></label><label>Tag<input name="tag"></label><div><button type="submit">Save product</button><button type="button" id="cancel-product" class="secondary">Cancel</button></div></form><div id="products-table"></div></section><section id="customers" class="panel"><h2>Customers & rewards</h2><div id="customers-table"></div></section><section id="reviews" class="panel"><h2>Customer reviews</h2><div id="reviews-table"></div></section><section id="rewards" class="panel"><h2>Reward requests</h2><p class="empty">Confirm only after checking that the free drink was handed to the customer.</p><div id="rewards-table"></div></section></main>
<dialog id="reward-confirm-dialog" class="admin-dialog" aria-labelledby="reward-confirm-title">
 <div class="admin-dialog-card">
  <p class="dialog-kicker">MHL COFFEE · REWARD</p>
  <h2 id="reward-confirm-title">Confirm reward redemption</h2>
  <p class="dialog-copy">Please verify that the free drink has been handed to this customer. Confirming will reset the customer's points to zero.</p>
  <div class="dialog-customer"><div><small>CUSTOMER NAME</small><strong id="confirm-reward-name">—</strong></div><div><small>PHONE NUMBER</small><strong id="confirm-reward-phone">—</strong></div><div><small>POINTS AFTER CONFIRMATION</small><strong>0 / 200</strong></div></div>
  <div class="admin-dialog-actions"><button type="button" class="secondary" id="cancel-reward-confirm">Cancel</button><button type="button" id="approve-reward-confirm">Confirm</button></div>
 </div>
</dialog>
<dialog id="availability-confirm-dialog" class="admin-dialog" aria-labelledby="availability-confirm-title">
 <div class="admin-dialog-card">
  <p class="dialog-kicker">MHL COFFEE · MENU</p>
  <h2 id="availability-confirm-title">Update product availability</h2>
  <p class="dialog-copy" id="availability-confirm-copy">Confirm whether this product should be visible on the website.</p>
  <div class="dialog-customer"><div><small>PRODUCT</small><strong id="availability-product-name">—</strong></div><div><small>WEBSITE VISIBILITY</small><strong id="availability-product-state">—</strong></div></div>
  <div class="admin-dialog-actions"><button type="button" class="secondary" id="cancel-availability-confirm">Cancel</button><button type="button" id="approve-availability-confirm">Confirm</button></div>
 </div>
</dialog>
<dialog id="delete-product-confirm-dialog" class="admin-dialog" aria-labelledby="delete-product-confirm-title">
 <div class="admin-dialog-card">
  <p class="dialog-kicker">MHL COFFEE · MENU</p>
  <h2 id="delete-product-confirm-title">Delete product permanently?</h2>
  <p class="dialog-copy" id="delete-product-confirm-copy">This product will be permanently removed from the website and database. This action cannot be undone.</p>
  <div class="dialog-customer"><div><small>PRODUCT</small><strong id="delete-product-name">—</strong></div><div><small>RESULT</small><strong>Removed from menu and database</strong></div></div>
  <div class="admin-dialog-actions"><button type="button" class="secondary" id="cancel-delete-product">Cancel</button><button type="button" id="approve-delete-product">Delete product</button></div>
 </div>
</dialog>
<meta name="csrf-token" content="<?=htmlspecialchars($_SESSION['csrf_token'],ENT_QUOTES,'UTF-8')?>"><script src="admin.js" defer></script><?php endif; ?></body></html>
