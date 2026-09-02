$baseUrl = "http://127.0.0.1:8000"


Write-Host "===== LOGIN ====="

$loginBody = @{
    email = "test@example.com"
    password = "Test12345"
} | ConvertTo-Json

$loginResponse = Invoke-RestMethod `
    -Uri "$baseUrl/auth/login" `
    -Method Post `
    -ContentType "application/json" `
    -Body $loginBody

$token = $loginResponse.access_token

Write-Host "Login successful"
Write-Host "JWT token received"


$headers = @{
    Authorization = "Bearer $token"
}


Write-Host ""
Write-Host "===== GET CURRENT USER ====="

$meResponse = Invoke-RestMethod `
    -Uri "$baseUrl/auth/me" `
    -Method Get `
    -Headers $headers

$meResponse | ConvertTo-Json


Write-Host ""
Write-Host "===== GET INTERVIEWS ====="

$interviews = Invoke-RestMethod `
    -Uri "$baseUrl/interviews/" `
    -Method Get `
    -Headers $headers

$interviews | ConvertTo-Json -Depth 10


if ($interviews.Count -eq 0) {
    Write-Host "No interviews found."
    exit
}


$interviewId = $interviews[0]._id

Write-Host ""
Write-Host "Using Interview ID: $interviewId"


Write-Host ""
Write-Host "===== GET SINGLE INTERVIEW ====="

$singleInterview = Invoke-RestMethod `
    -Uri "$baseUrl/interviews/$interviewId" `
    -Method Get `
    -Headers $headers

$singleInterview | ConvertTo-Json -Depth 10


Write-Host ""
Write-Host "===== UPDATE INTERVIEW ====="

$updateBody = @{
    title = "C++ Interview Updated"
    questions = @(
        @{
            question = "What is OOP?"
            answer = "OOP stands for Object Oriented Programming."
        },
        @{
            question = "What is inheritance?"
            answer = "Inheritance allows one class to acquire properties and behavior from another class."
        }
    )
} | ConvertTo-Json -Depth 10

$updateResponse = Invoke-RestMethod `
    -Uri "$baseUrl/interviews/$interviewId" `
    -Method Put `
    -Headers $headers `
    -ContentType "application/json" `
    -Body $updateBody

$updateResponse | ConvertTo-Json


Write-Host ""
Write-Host "===== VERIFY UPDATED INTERVIEW ====="

$updatedInterview = Invoke-RestMethod `
    -Uri "$baseUrl/interviews/$interviewId" `
    -Method Get `
    -Headers $headers

$updatedInterview | ConvertTo-Json -Depth 10


Write-Host ""
Write-Host "===== DELETE INTERVIEW ====="

$deleteResponse = Invoke-RestMethod `
    -Uri "$baseUrl/interviews/$interviewId" `
    -Method Delete `
    -Headers $headers

$deleteResponse | ConvertTo-Json


Write-Host ""
Write-Host "===== VERIFY DELETION ====="

try {
    Invoke-RestMethod `
        -Uri "$baseUrl/interviews/$interviewId" `
        -Method Get `
        -Headers $headers
}
catch {
    Write-Host "Interview successfully deleted."
}