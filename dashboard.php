<?php
require_once 'config.php';
require_once 'auth.php';

header('Content-Type: application/json');

$auth = new Auth($pdo);
if (!$auth->isLoggedIn()) {
    http_response_code(401);
    echo json_encode(['error' => 'Unauthorized']);
    exit;
}

$user = $auth->getUser();
$survey = new Survey($pdo);

if ($user['role'] === 'admin') {
    $admin = new AdminFunctions($pdo);
    $data = $admin->getDashboardStats();
    $data['user'] = $user;
} else {
    // User dashboard data
    $stmt = $this->pdo->prepare("
        SELECT COUNT(*) as available_surveys 
        FROM surveys 
        WHERE status = 'active'
    ");
    $stmt->execute();
    $available = $stmt->fetch(PDO::FETCH_ASSOC);
    
    $stmt = $this->pdo->prepare("
        SELECT COUNT(*) as my_responses 
        FROM responses 
        WHERE user_id = ?
    ");
    $stmt->execute([$user['id']]);
    $responses = $stmt->fetch(PDO::FETCH_ASSOC);
    
    $data = [
        'available_surveys' => $available['available_surveys'],
        'my_responses' => $responses['my_responses'],
        'user' => $user
    ];
}

echo json_encode($data);
?>