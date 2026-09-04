<?php
include_once('db_connect.php');

if (isset($_POST['user_id']) && isset($_POST['action'])) {
    $email = $_POST['user_id']; // this is the email now
    $action = $_POST['action'];
    
    $status = ($action === 'activate') ? 'Active' : 'Inactive';
    
    $stmt = $conn->prepare("UPDATE users SET status = ? WHERE Email = ?");
    $stmt->bind_param("ss", $status, $email);

    if ($stmt->execute()) {
        echo "User status updated to $status.";
    } else {
        echo "Failed to update user.";
    }

    $stmt->close();
    $conn->close();
} else {
    echo "Invalid request.";
}

?>
