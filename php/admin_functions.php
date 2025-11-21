<?php
require_once 'config.php';
require_once 'auth.php';

class AdminFunctions {
    private $pdo;
    
    public function __construct($pdo) {
        $this->pdo = $pdo;
    }
    
    public function getDashboardStats() {
        $stats = [];
        
        // Total surveys
        $stmt = $this->pdo->query("SELECT COUNT(*) as count FROM surveys");
        $stats['total_surveys'] = $stmt->fetch(PDO::FETCH_ASSOC)['count'];
        
        // Total users
        $stmt = $this->pdo->query("SELECT COUNT(*) as count FROM users WHERE role = 'user'");
        $stats['total_users'] = $stmt->fetch(PDO::FETCH_ASSOC)['count'];
        
        // Total responses
        $stmt = $this->pdo->query("SELECT COUNT(*) as count FROM responses");
        $stats['total_responses'] = $stmt->fetch(PDO::FETCH_ASSOC)['count'];
        
        // Active surveys
        $stmt = $this->pdo->query("SELECT COUNT(*) as count FROM surveys WHERE status = 'active'");
        $stats['active_surveys'] = $stmt->fetch(PDO::FETCH_ASSOC)['count'];
        
        return $stats;
    }
    
    public function getAllUsers() {
        $stmt = $this->pdo->query("SELECT * FROM users ORDER BY created_at DESC");
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
    
    public function getRecentResponses($limit = 5) {
        $stmt = $this->pdo->prepare("
            SELECT r.*, u.name as user_name, s.title as survey_title 
            FROM responses r 
            LEFT JOIN users u ON r.user_id = u.id 
            LEFT JOIN surveys s ON r.survey_id = s.id 
            ORDER BY r.created_at DESC 
            LIMIT ?
        ");
        $stmt->execute([$limit]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
}
?>