<?php
require_once 'config.php';

class Survey {
    private $pdo;
    
    public function __construct($pdo) {
        $this->pdo = $pdo;
    }
    
    public function create($title, $description, $createdBy, $status = 'draft') {
        $stmt = $this->pdo->prepare("INSERT INTO surveys (title, description, created_by, status) VALUES (?, ?, ?, ?)");
        return $stmt->execute([$title, $description, $createdBy, $status]);
    }
    
    public function getSurveys($userId = null, $role = 'user') {
        if ($role === 'admin') {
            $stmt = $this->pdo->prepare("SELECT * FROM surveys ORDER BY created_at DESC");
            $stmt->execute();
        } else {
            $stmt = $this->pdo->prepare("SELECT * FROM surveys WHERE status = 'active' ORDER BY created_at DESC");
            $stmt->execute();
        }
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
    
    public function getSurvey($id) {
        $stmt = $this->pdo->prepare("SELECT * FROM surveys WHERE id = ?");
        $stmt->execute([$id]);
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }
    
    public function update($id, $title, $description, $status) {
        $stmt = $this->pdo->prepare("UPDATE surveys SET title = ?, description = ?, status = ?, updated_at = NOW() WHERE id = ?");
        return $stmt->execute([$title, $description, $status, $id]);
    }
    
    public function delete($id) {
        // Delete related records first (questions, responses)
        $this->pdo->prepare("DELETE FROM questions WHERE survey_id = ?")->execute([$id]);
        $this->pdo->prepare("DELETE FROM responses WHERE survey_id = ?")->execute([$id]);
        
        $stmt = $this->pdo->prepare("DELETE FROM surveys WHERE id = ?");
        return $stmt->execute([$id]);
    }
}
?>