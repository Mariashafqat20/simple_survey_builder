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

$user = new User($pdo);
$input = json_decode(file_get_contents('php://input'), true);

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        $users = $user->getAllUsers();
        echo json_encode($users);
        break;
        
    case 'POST':
        $result = $user->create(
            $input['name'],
            $input['email'],
            $input['password'],
            $input['role'] ?? 'user'
        );
        echo json_encode(['success' => $result]);
        break;
        
    case 'PUT':
        $result = $user->update(
            $input['id'],
            $input['name'],
            $input['email'],
            $input['role']
        );
        echo json_encode(['success' => $result]);
        break;
        
    case 'DELETE':
        $result = $user->delete($input['id']);
        echo json_encode(['success' => $result]);
        break;
}
?>