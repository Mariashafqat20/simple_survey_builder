<?php
// Database configuration
define('DB_HOST', 'localhost');
define('DB_NAME', 'survey_builder');
define('DB_USER', 'username');
define('DB_PASS', 'password');

// Application settings
define('APP_NAME', 'Survey Builder Pro');
define('APP_VERSION', '2.0.0');
define('DEBUG_MODE', true);

// Session configuration
session_start();

// Database connection
try {
    $pdo = new PDO("mysql:host=" . DB_HOST . ";dbname=" . DB_NAME, DB_USER, DB_PASS);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch(PDOException $e) {
    die("Connection failed: " . $e->getMessage());
}
?>