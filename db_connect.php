<?php
// Database connection details

$servername = "localhost";
$username = "s24400014_bookandgo";
$password = "iamJOCKO12345"; 
$dbname = "s24400014_bookandgo"; 

// $servername = "localhost";
// $username = "root";
// $password = ""; 
// $dbname = "s24400014_registration_db"; 

// Create connection
$conn = new mysqli($servername, $username, $password, $dbname);

// Check connection
if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}
?>
