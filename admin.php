<?php
require_once 'config.php';
require_once 'auth.php';

header('Content-Type: application/json');

$auth = new Auth($pdo);
if (!$auth->isLoggedIn() || $_SESSION['user_role'] !== 'admin') {
    http_response_code(403);
    echo json_encode(['error' => 'Forbidden']);
    exit;
}

$admin = new AdminFunctions($pdo);

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stats = $admin->getDashboardStats();
    $recentResponses = $admin->getRecentResponses();
    
    echo json_encode([
        'stats' => $stats,
        'recent_responses' => $recentResponses
    ]);
}
?>