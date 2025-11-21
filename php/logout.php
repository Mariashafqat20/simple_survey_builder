<?php
require_once 'config.php';
require_once 'auth.php';

header('Content-Type: application/json');

$auth = new Auth($pdo);
$result = $auth->logout();

echo json_encode(['success' => $result]);
?>