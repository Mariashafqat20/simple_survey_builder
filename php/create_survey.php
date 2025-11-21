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
$input = json_decode(file_get_contents('php://input'), true);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $survey = new Survey($pdo);
    
    try {
        $result = $survey->create(
            $input['title'],
            $input['description'],
            $user['id'],
            $input['status'] ?? 'draft'
        );
        
        if ($result) {
            echo json_encode(['success' => true, 'message' => 'Survey created successfully']);
        } else {
            echo json_encode(['success' => false, 'error' => 'Failed to create survey']);
        }
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => $e->getMessage()]);
    }
}
?>