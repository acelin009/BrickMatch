
$ErrorActionPreference = "Stop"

Set-Location (Split-Path $PSScriptRoot -Parent)

$HostUrl = "http://127.0.0.1:8000"

$ReportDir = "reports/load_tests"

New-Item `
    -ItemType Directory `
    -Force `
    -Path $ReportDir | Out-Null

$Scenarios = @(
    @{
        Name = "smoke"
        Users = 1
        Spawn = 1
        Duration = "30s"
    },
    @{
        Name = "light"
        Users = 5
        Spawn = 1
        Duration = "60s"
    },
    @{
        Name = "moderate"
        Users = 10
        Spawn = 2
        Duration = "60s"
    },
    @{
        Name = "concurrent"
        Users = 25
        Spawn = 5
        Duration = "120s"
    },
    @{
        Name = "stress"
        Users = 50
        Spawn = 5
        Duration = "120s"
    }
)

foreach ($Scenario in $Scenarios) {

    Write-Host ""
    Write-Host "================================="
    Write-Host "Scenario: $($Scenario.Name)"
    Write-Host "Users: $($Scenario.Users)"
    Write-Host "Duration: $($Scenario.Duration)"
    Write-Host "================================="

    $Prefix = "$ReportDir/$($Scenario.Name)"

    locust `
        -f tests/locustfile.py `
        --headless `
        --host $HostUrl `
        --users $Scenario.Users `
        --spawn-rate $Scenario.Spawn `
        --run-time $Scenario.Duration `
        --stop-timeout 15 `
        --csv $Prefix `
        --csv-full-history `
        --html "$Prefix.html" `
        --exit-code-on-error 1

    if ($LASTEXITCODE -ne 0) {

        throw "Scenario failed. Inspect reports before increasing load."

    }

    Write-Host "Scenario completed."

    Start-Sleep -Seconds 10
}

Write-Host ""
Write-Host "ALL LOAD TESTS COMPLETED"
