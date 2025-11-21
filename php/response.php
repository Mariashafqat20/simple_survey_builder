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

$input = json_decode(file_get_contents('php://input'), true);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $user = $auth->getUser();
    
    try {
        $stmt = $this->pdo->prepare("INSERT INTO responses (survey_id, user_id, answers) VALUES (?, ?, ?)");
        $result = $stmt->execute([
            $input['survey_id'],
            $user['id'],
            json_encode($input['answers'])
        ]);
        
        if ($result) {
            echo json_encode(['success' => true, 'message' => 'Response submitted successfully']);
        } else {
            echo json_encode(['success' => false, 'error' => 'Failed to submit response']);
        }
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => $e->getMessage()]);
    }
}
?>