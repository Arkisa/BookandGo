<?php
session_start();
error_reporting(E_ALL);
ini_set('display_errors', 1);

include 'db_connect.php';

// Handle form submission
if ($_SERVER["REQUEST_METHOD"] == "POST") {
    $email = trim($_POST['email'] ?? '');
    $password = trim($_POST['pass1'] ?? '');

    if (empty($email) || empty($password)) {
        $_SESSION['login_error'] = "Both email and password are required.";
        header("Location: index.php");
        exit();
    }

    $sql = "SELECT Email, Password, Role FROM users WHERE Email = ?";
    $stmt = $conn->prepare($sql);
    if ($stmt) {
        $stmt->bind_param("s", $email);
        $stmt->execute();
        $result = $stmt->get_result();

        if ($result && $result->num_rows == 1) {
            $row = $result->fetch_assoc();
            $stored_password = $row['Password'];

            if ($password === $stored_password) { // NOTE: You should hash passwords in real apps
                $_SESSION['email'] = $row['Email'];
                $_SESSION['role'] = $row['Role'];

                if ($row['Role'] === 'Admin') {
                    header("Location: dash_admin.php");
                } elseif ($row['Role'] === 'Service Provider') {
                    header("Location: dash_serviceprovider.php");
                } else {
                    header("Location: dash_customer.php");
                }
                exit();
            } else {
                $_SESSION['login_error'] = "Incorrect password.";
                header("Location: index.php");
                exit();
            }
        } else {
            $_SESSION['login_error'] = "No account found with this email.";
            header("Location: index.php");
            exit();
        }

        $stmt->close();
    } else {
        $_SESSION['login_error'] = "Database error: " . $conn->error;
        header("Location: index.php");
        exit();
    }
}

$conn->close();
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Login</title>
    <link rel="stylesheet" href="reg_log.css">

    <script>

    function validateForm(event) {
        event.preventDefault();
        document.querySelectorAll('.error').forEach(e => e.textContent = '');

        let email = document.getElementById("email").value;
        let pass1 = document.getElementById("pass1").value;
        let isValid = true;

        if(email.trim() === "") {
            document.getElementById("email-error").textContent = "Please enter your email";
            isValid = false;
        } else if (!email.match(/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$/)) {
            document.getElementById("email-error").textContent = "Please enter a valid email";
            isValid = false;
        }

        if(pass1.trim() === "") {
            document.getElementById("pass1-error").textContent = "Please enter your password";
            isValid = false;
        }

        if (isValid) {
            document.getElementById('login').submit();
            return true;
        }
        
        return false;
    }

    document.addEventListener("DOMContentLoaded", function () {
        document.getElementById('clear').addEventListener('click', function () {
            if (confirm("Are you sure you want to clear the form?")) {
                document.getElementById('login').reset();
                document.querySelectorAll('.error').forEach(e => e.textContent = '');
            }
        });
        document.getElementById('login').addEventListener('submit', validateForm);
    });

    </script>
</head>
<body>
    
    <form action="index.php" method="post" id="login">

        <label for="email">Email:</label>
        <input type="text" id="email" name="email"><br>
        <span id="email-error" class="error"></span><br>

        <label for="pass1">Password:</label>
        <input type="password" id="pass1" name="pass1"><br>
        <span id="pass1-error" class="error"></span><br>

        <div class="form-buttons">
            <input type="submit" value="Submit">
            <button type="button" id="clear">Clear</button>
        </div>

        <?php
        if (!empty($_SESSION['login_error'])) {
            echo '<p style="color:red;">' . $_SESSION['login_error'] . '</p>';
            unset($_SESSION['login_error']);
        }
        ?>

        <div class="footer">
            <p>Don't have an account? <a href="registration.php">Register now</a></p>

        </div>
    </form>

</body>
<?php include_once 'footer.php'; ?>
</html>
