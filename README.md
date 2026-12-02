# MHL Coffee

A coffee shop website built with HTML, CSS, JavaScript, PHP and MySQL.
Customers can see the menu, order, book a table, write reviews and earn reward points. The admin manages everything from a dashboard.

- Project folder: `MHL_Coffee`
- Database name: `mhl_coffee`

## How to open

1. Copy the `MHL_Coffee` folder into `C:\xampp\htdocs\`.
2. Start **Apache** and **MySQL** in XAMPP.
3. Open `http://localhost/phpmyadmin/`, click **Import**, choose `database.sql`, then click **Go**.
4. Open `http://localhost/MHL_Coffee/admin/setup.php` and create the admin account (password 12+ characters).
5. Delete `admin/setup.php`.

## Links

- Website: `http://localhost/MHL_Coffee/`
- Admin: `http://localhost/MHL_Coffee/admin/`

Always open the links above. Do not double-click the files, because PHP needs Apache.

## Database settings (config.php)

Database `mhl_coffee`, user `root`, empty password.

## Features

- Menu: Hot, Cold and Dessert
- Orders: 25 reward points for each completed order
- Table booking
- Customer reviews
- Rewards: a free drink at 200 points
- Admin: orders, bookings, products, customers, reviews and rewards
