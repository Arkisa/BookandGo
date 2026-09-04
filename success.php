<?php
session_start();
$message = isset($_SESSION['message']) ? $_SESSION['message'] : "You have successfully registered!";
unset($_SESSION['message']);
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Registration Successful</title>
     <style>

* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}
    body {
        margin: 0;
        background-color: #4ea6e2;
    }

    .center-wrapper {
        display: flex;
        justify-content: center;
        align-items: center;
        height: 100vh;
    }
.success-container {
    max-width: 600px;
    text-align: center;
    background-color: #fff;
    padding: 30px;
    border-radius: 8px;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

/* Header */
.success-container h2 {
    font-size: 24px;
    color: #2c3e50;
    margin-bottom: 15px;
}

/* Message paragraph */
.success-container p {
    font-size: 18px;
    color: #555;
    margin-bottom: 20px;
}

.success-container a {
    display: inline-block;
    background-color: #3498db;
    color: white;
    text-decoration: none;
    padding: 10px 20px;
    border-radius: 4px;
    font-weight: 500;
    transition: background-color 0.3s;
}


    </style>
</head>
<body>
    <div class="center-wrapper">
        <div class="success-container">
            <h2>Registration Successful </h2>
            <p><?php echo htmlspecialchars($message); ?></p>
            <a href="index.php">Go to Login</a>
        </div>
    </div>

</body>
<?php include 'footer.php'; ?>
</html>
