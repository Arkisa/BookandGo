<?php
session_start();
session_destroy(); // Log the user out automatically
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Account Deactivated</title>
    <link rel="stylesheet" href="dash_serviceprovider.css">
    <style>
        .deactivated-container {
            max-width: 500px;
            margin: 100px auto;
            text-align: center;
            background: #fff;
            padding: 40px;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .deactivated-container h2 {
            color: #e74c3c;
            font-size: 28px;
        }
        .deactivated-container p {
            margin: 20px 0;
            color: #555;
            font-size: 18px;
        }
        .deactivated-container button {
            background-color: #3498db;
            border: none;
            color: white;
            padding: 12px 24px;
            border-radius: 5px;
            font-size: 16px;
            cursor: pointer;
        }
        .deactivated-container button:hover {
            background-color: #2980b9;
        }
    </style>
</head>
<body>

<div class="deactivated-container">
    <h2>Account Deactivated</h2>
    <p>Your account is currently deactivated.<br>Please contact support for assistance.</p>
    <button onclick="window.location.href='index.php'">Return to Login</button>
</div>

</body>
<?php include 'footer.php'; ?>
</html>
