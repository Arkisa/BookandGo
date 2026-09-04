<?php
include 'db_connect.php';

$firstname = 'Service Provider';
if (isset($_SESSION['email'])) {
    $email = $_SESSION['email'];
    $stmt = $conn->prepare("SELECT Firstname FROM users WHERE Email = ?");
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();
    if ($result && $row = $result->fetch_assoc()) {
        $firstname = $row['Firstname'];
    }
}

?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Dashboard Header</title>
  <link rel="stylesheet" href="dash_serviceprovider.css">
</head>
<body>
<div class="header">
    <h2>Welcome, <?php echo htmlspecialchars($firstname); ?>!</h2>
    <div class="nav-links">
      <a href="dash_serviceprovider.php">Manage Appearance</a>
      <a href="dash_serviceprovider_manageprices.php">Manage Prices</a>
      <a href="dash_serviceprovider_bookings.php">My Bookings</a>
    </div>
    <button onclick="logout()" class="logout-button">Logout</button>
</div>
<script>
function logout() {
    sessionStorage.clear();
    localStorage.clear();
    window.location.href = "index.php";
}
</script>
