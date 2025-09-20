@echo off
echo Fixing Metrics Section...
echo ========================

echo Step 1: Adding sample metrics to database...
call add-sample-metrics.bat

echo Step 2: Generating additional metrics via API...
curl -X POST http://localhost:8000/api/generate-metrics

echo Step 3: Testing metrics endpoint...
curl http://localhost:8000/api/metrics/summary

echo.
echo ✅ Metrics section should now show data!
echo 📊 Check: http://localhost:3000 (Metrics section)
echo 🔗 API: http://localhost:8000/api/metrics
pause