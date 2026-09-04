<?php
session_start();
include 'db_connect.php';

$errors = [];
$success_message = "";

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    $firstname = trim($_POST['fn']);
    $lastname = trim($_POST['ln']);
    $email = trim($_POST['email']);
    $age = trim($_POST['age']);
    $role = isset($_POST['role']) ? $_POST['role'] : 'C';
    $password1 = trim($_POST['pass1']);
    $password2 = trim($_POST['pass2']);
    $role = (($role == 'S') ? 'Service Provider' : 'Customer');

    // Validation
    if (empty($firstname) || empty($lastname) || empty($email) || empty($age) || empty($password1) || empty($password2)) {
        $errors[] = "All fields are required!";
    }

    // Check if email already exists
    $check_email_query = "SELECT * FROM users WHERE Email = ?";
    $stmt = $conn->prepare($check_email_query);
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $check_result = $stmt->get_result();


    // Check if passwords match
    if ($password1 !== $password2) {
        $errors[] = "Passwords do not match!";
    }

    // If no errors, proceed
    if (empty($errors)) {
        $sql = "INSERT INTO users (Firstname, Lastname, Email, Age, Role, Password) VALUES (?, ?, ?, ?, ?, ?)";
        $stmt = $conn->prepare($sql);
        $stmt->bind_param("ssssss", $firstname, $lastname, $email, $age, $role, $password1);

if ($stmt->execute()) {
            if ($role == 'Service Provider') {
                // Insert into services table
                $service_sql = "INSERT INTO services (email) VALUES (?) ON DUPLICATE KEY UPDATE email=?";
                $service_stmt = $conn->prepare($service_sql);
                $service_stmt->bind_param("ss", $email, $email);
                $service_stmt->execute();
        
                // Insert into service_prices table (optional placeholder row)
                $price_sql = "INSERT INTO prices (email, title, price, description) VALUES (?, '', 0.00, '')";
                $price_stmt = $conn->prepare($price_sql);
                $price_stmt->bind_param("s", $email);
                $price_stmt->execute();
            }
        
            header("Location: success.php");
            exit();
        }
         else {
            $errors[] = "Database error: " . $conn->error;
        }
    }
}
$conn->close();
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Registration</title>
    <link rel="stylesheet" href="reg_log.css">
    <script>
        

    function validateForm(event) {
        event.preventDefault();
        document.querySelectorAll('.error').forEach(e => e.textContent = '');

        let fn = document.getElementById("fn").value;
        let ln = document.getElementById("ln").value;
        let email = document.getElementById("email").value;
        let age = document.getElementById("age").value;
        let role = document.querySelector('input[name="role"]:checked');
        let pass1 = document.getElementById("pass1").value;
        let pass2 = document.getElementById("pass2").value;
        let agree = document.getElementById("agree").checked;
        let isValid = true;

        if(fn.trim() === "") {
            document.getElementById("fn-error").textContent = "Please enter your firstname";
            isValid = false;
        }

        if(ln.trim() === "") {
            document.getElementById("ln-error").textContent = "Please enter your lastname";
            isValid = false;
        }

        if(email.trim() === "") {
            document.getElementById("email-error").textContent = "Please enter your email";
            isValid = false;
        } else if (!email.match(/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$/)) {
            document.getElementById("email-error").textContent = "Please enter a valid email";
            isValid = false;
        }

        if(age.trim() === "") {
            document.getElementById("age-error").textContent = "Please enter your age";
            isValid = false;
        } else if (isNaN(age)) {
            document.getElementById("age-error").textContent = "Age must be a number";
            isValid = false;
        }

        if(!role) {
            document.getElementById("role-error").textContent = "Please select a role";
            isValid = false;
        }

        if(pass1.trim() === "") {
            document.getElementById("pass1-error").textContent = "Please enter a password";
            isValid = false;
        }

        if(pass2.trim() === "") {
            document.getElementById("pass2-error").textContent = "Please confirm your password";
            isValid = false;
        } else if (pass1 !== pass2) {
            document.getElementById("pass2-error").textContent = "Passwords must match";
            isValid = false;
        }

        if (!agree) {
            document.getElementById("agree-error").textContent = "You must agree to the policy";
            isValid = false;
        }

        if (isValid) {
            document.getElementById('registration').submit();
        }
    }

    function showPolicy() {
        let policyContent = document.getElementById('policy-content');
        policyContent.style.display = (policyContent.style.display === 'none' || policyContent.style.display === '') ? 'block' : 'none';
    }

    function acceptPolicy() {
        let agreeCheckbox = document.getElementById('agree');
        agreeCheckbox.checked = true;
        document.getElementById("agree-error").textContent = "";
    }

    document.addEventListener("DOMContentLoaded", function () {
        document.getElementById('clear').addEventListener('click', function () {
            if (confirm("Are you sure you want to clear the form?")) {
                document.getElementById('registration').reset();
                document.querySelectorAll('.error').forEach(e => e.textContent = '');
            }
        });
        document.getElementById('registration').addEventListener('submit', validateForm);
    });
    </script>
</head>
<body>

<?php if (!empty($errors)): ?>
    <div style="color:red;">
        <?php foreach ($errors as $error) echo "<p>$error</p>"; ?>
    </div>
<?php endif; ?>

<?php if (!empty($success_message)): ?>
    <div style="color:green;">
        <p><?php echo $success_message; ?></p>
    </div>
<?php endif; ?>

<form action="registration.php" method="post" id="registration">
    <label for="fn">Firstname:</label>
    <input type="text" id="fn" name="fn"><br>
    <span id="fn-error" class="error"></span><br>

    <label for="ln">Lastname:</label>
    <input type="text" id="ln" name="ln"><br>
    <span id="ln-error" class="error"></span><br>

    <label for="email">Email:</label>
    <input type="text" id="email" name="email">
    <span id="email-error" class="error"></span><br>

    <label for="age">Age:</label>
    <input type="text" id="age" name="age">
    <span id="age-error" class="error"></span><br>

    <div class="radio-group">
        <label class="role-label">Role:</label>
        <div class="radio-option">
            <input type="radio" id="S" name="role" value="S">
            <label for="S">Service Provider</label>

            <input type="radio" id="C" name="role" value="C">
            <label for="C">Customer</label>
        </div>
    </div>
    <span id="role-error" class="error"></span><br>

    <label for="pass1">Password:</label>
    <input type="password" id="pass1" name="pass1"><br>
    <span id="pass1-error" class="error"></span><br>

    <label for="pass2">Confirm Password:</label>
    <input type="password" id="pass2" name="pass2"><br>
    <span id="pass2-error" class="error"></span><br><br>

    <button type="button" onclick="showPolicy()">View Policy</button>
    <div id="policy-content" style="display:none;">
        <p>By registering, you agree to our terms and conditions.</p>
        <div class="policy-agreement">
            <input type="checkbox" id="agree" name="agree">
            <label for="agree">I agree to the policy</label>
        </div>
        <button type="button" onclick="acceptPolicy()">Accept</button>
    </div>
    <span id="agree-error" class="error"></span>

    <div class="form-buttons">
        <input type="submit" value="Submit">
        <button type="button" id="clear">Clear</button>
    </div>

    <div class="footer">
        <p>Already have an account? <a href="index.php">Log in now</a></p>
    </div>
</form>

<?php include 'footer.php'; ?>

</body>
</html>
