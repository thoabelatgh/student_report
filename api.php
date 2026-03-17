<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

$allowedClasses = ['8th', '9th', '10th'];

function getClassName() {
    global $allowedClasses;
    $class = $_GET['class'] ?? '';
    if (!in_array($class, $allowedClasses, true)) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid class name']);
        exit;
    }
    return $class;
}

function getDataFile($class) {
    return __DIR__ . '/data/' . $class . '.json';
}

function readData($file) {
    if (!file_exists($file)) {
        return [];
    }
    $content = file_get_contents($file);
    return json_decode($content, true) ?: [];
}

function writeData($file, $data) {
    file_put_contents($file, json_encode($data, JSON_PRETTY_PRINT));
}

function sanitize($value) {
    return htmlspecialchars(strip_tags(trim($value)), ENT_QUOTES, 'UTF-8');
}

function validateMarks($value) {
    $val = intval($value);
    return ($val >= 0 && $val <= 100) ? $val : null;
}

$action = $_GET['action'] ?? '';
$class = getClassName();
$file = getDataFile($class);

switch ($action) {
    case 'list':
        $data = readData($file);
        echo json_encode($data);
        break;

    case 'add':
        $input = json_decode(file_get_contents('php://input'), true);
        if (!$input) {
            http_response_code(400);
            echo json_encode(['error' => 'Invalid input']);
            exit;
        }

        $data = readData($file);

        $regno = sanitize($input['regno'] ?? '');
        $name = sanitize($input['name'] ?? '');

        if (empty($regno) || empty($name)) {
            http_response_code(400);
            echo json_encode(['error' => 'Reg No and Name are required']);
            exit;
        }

        // Check duplicate regno
        foreach ($data as $student) {
            if ($student['regno'] === $regno) {
                http_response_code(400);
                echo json_encode(['error' => 'Registration number already exists']);
                exit;
            }
        }

        $subjects = ['math', 'science', 'english', 'history', 'geography'];
        $newStudent = ['regno' => $regno, 'name' => $name];
        foreach ($subjects as $sub) {
            $mark = validateMarks($input[$sub] ?? 0);
            if ($mark === null) {
                http_response_code(400);
                echo json_encode(['error' => "Invalid marks for $sub (0-100)"]);
                exit;
            }
            $newStudent[$sub] = $mark;
        }

        $data[] = $newStudent;
        writeData($file, $data);
        echo json_encode(['success' => true, 'message' => 'Student added successfully']);
        break;

    case 'update':
        $input = json_decode(file_get_contents('php://input'), true);
        if (!$input) {
            http_response_code(400);
            echo json_encode(['error' => 'Invalid input']);
            exit;
        }

        $data = readData($file);
        $regno = sanitize($input['regno'] ?? '');
        $found = false;

        foreach ($data as &$student) {
            if ($student['regno'] === $regno) {
                $student['name'] = sanitize($input['name'] ?? $student['name']);
                $subjects = ['math', 'science', 'english', 'history', 'geography'];
                foreach ($subjects as $sub) {
                    if (isset($input[$sub])) {
                        $mark = validateMarks($input[$sub]);
                        if ($mark === null) {
                            http_response_code(400);
                            echo json_encode(['error' => "Invalid marks for $sub (0-100)"]);
                            exit;
                        }
                        $student[$sub] = $mark;
                    }
                }
                $found = true;
                break;
            }
        }
        unset($student);

        if (!$found) {
            http_response_code(404);
            echo json_encode(['error' => 'Student not found']);
            exit;
        }

        writeData($file, $data);
        echo json_encode(['success' => true, 'message' => 'Student updated successfully']);
        break;

    case 'delete':
        $input = json_decode(file_get_contents('php://input'), true);
        if (!$input) {
            http_response_code(400);
            echo json_encode(['error' => 'Invalid input']);
            exit;
        }

        $data = readData($file);
        $regno = sanitize($input['regno'] ?? '');
        $newData = array_values(array_filter($data, function ($s) use ($regno) {
            return $s['regno'] !== $regno;
        }));

        if (count($newData) === count($data)) {
            http_response_code(404);
            echo json_encode(['error' => 'Student not found']);
            exit;
        }

        writeData($file, $newData);
        echo json_encode(['success' => true, 'message' => 'Student deleted successfully']);
        break;

    default:
        http_response_code(400);
        echo json_encode(['error' => 'Invalid action']);
        break;
}
