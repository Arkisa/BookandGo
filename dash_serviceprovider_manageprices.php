<?php
session_start();

include 'db_connect.php';

if (!isset($_SESSION['email'])) {
    header('Location: index.php');
    exit();
}

$email = $_SESSION['email'];

// Check user status and role and get first name from users table
$status_query = "SELECT Status, Role, Firstname FROM users WHERE Email = ?";
$stmt = $conn->prepare($status_query);
$stmt->bind_param("s", $email);
$stmt->execute();
$status_result = $stmt->get_result();
$user = $status_result->fetch_assoc();

if (!$user || $user['Status'] !== 'Active' || $user['Role'] !== 'Service Provider') {
    header('Location: access_denied.php');
    exit();
}

$provider_first_name = '';
if (!empty($user['Firstname'])) {
    $provider_first_name = htmlspecialchars($user['Firstname']);
}
 
// ADD price
if (isset($_POST['add_price'])) {
    $title = $_POST['title'];
    $price = $_POST['price'];
    $description = $_POST['description'];
    $duration = $_POST['duration'];

    $stmt = $conn->prepare("INSERT INTO prices (title, email, price, description, duration) VALUES (?, ?, ?, ?, ?)");
    $stmt->bind_param("ssdsi", $title, $email, $price, $description, $duration);
    $stmt->execute();
    header("Location: dash_serviceprovider_manageprices.php");
    exit();
}

// EDIT price
if (isset($_POST['edit_price'])) {
    $id = $_POST['id'];
    $title = $_POST['title'];
    $price = $_POST['price'];
    $description = $_POST['description'];
    $duration = $_POST['duration'];

    $stmt = $conn->prepare("UPDATE prices SET title=?, price=?, description=?, duration=? WHERE id=? AND email=?");
    $stmt->bind_param("sdsiis", $title, $price, $description, $duration, $id, $email);
    $stmt->execute();
    header("Location: dash_serviceprovider_manageprices.php");
    exit();
}

// DELETE price
if (isset($_GET['delete'])) {
    $id = $_GET['delete'];
    $stmt = $conn->prepare("DELETE FROM prices WHERE id=? AND email=?");
    $stmt->bind_param("is", $id, $email);
    $stmt->execute();
    header("Location: dash_serviceprovider_manageprices.php");
    exit();
}

// GET prices for this provider
$stmt = $conn->prepare("SELECT * FROM prices WHERE email=? ORDER BY id DESC");
$stmt->bind_param("s", $email);
$stmt->execute();
$prices = $stmt->get_result();
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Manage Prices</title>
    <link rel="stylesheet" href="dash_serviceprovider_manageprices.css">
</head>
<body>
    <?php include_once 'head_serviceprovider.php' ?>
    <div class="container">
        <h3>Your Service Prices</h3>
        
        <table>
            <tr>
                <th>Title</th>
                <th>Price</th>
                <th>Description</th>
                <th>Duration (hours)</th>
                <th>Actions</th>
            </tr>
            <?php while ($row = $prices->fetch_assoc()): ?>
                <tr>
                    <form method="POST">
                        <input type="hidden" name="id" value="<?= $row['id'] ?>">
                        <td><input type="text" name="title" value="<?= htmlspecialchars($row['title']) ?>"></td>
                        <td><input type="number" step="0.01" name="price" value="<?= $row['price'] ?>"></td>
                        <td><textarea name="description"><?= htmlspecialchars($row['description']) ?></textarea></td>
                        <td><input type="number" name="duration" value="<?= htmlspecialchars($row['duration']) ?>" required></td>
                        <td>
                            <button type="submit" name="edit_price" class="btn">Save</button>
                            <a href="?delete=<?= $row['id'] ?>" onclick="return confirm('Delete this price?')" class="btn danger">Delete</a>
                        </td>
                    </form>
                </tr>
            <?php endwhile; ?>
        </table>

        <h3>Add New Price</h3>
        <form method="POST" class="form-container">
            <label>Title</label>
            <input type="text" name="title" required>
            
            <label>Price</label>
            <input type="number" step="0.01" name="price" required>
            
            <label>Description</label>
            <textarea name="description" rows="3" required></textarea>

            <label>Duration (hours)</label>
            <input type="number" name="duration" required>
            
            <button type="submit" name="add_price" class="btn">Add Price</button>
        </form>
    </div>
    <?php include 'footer.php'; ?>
</body>
</html>
