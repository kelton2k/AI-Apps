import requests
import sys
import json
from datetime import datetime
import time

class VeridianAnalyticsAPITester:
    def __init__(self, base_url="https://veridian-charts.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def test_api_root(self):
        """Test API root endpoint"""
        try:
            response = requests.get(f"{self.api_url}/", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            if success:
                data = response.json()
                details += f", Message: {data.get('message', 'No message')}"
            self.log_test("API Root Endpoint", success, details)
            return success
        except Exception as e:
            self.log_test("API Root Endpoint", False, str(e))
            return False

    def test_stock_analysis(self, ticker, timeframe):
        """Test stock analysis endpoint"""
        try:
            payload = {
                "ticker": ticker,
                "timeframe": timeframe
            }
            
            print(f"\n🔍 Testing analysis for {ticker} ({timeframe})...")
            response = requests.post(
                f"{self.api_url}/analyze", 
                json=payload, 
                timeout=60  # Longer timeout for AI analysis
            )
            
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                # Validate response structure
                required_fields = ['id', 'ticker', 'timeframe', 'current_price', 
                                 'support_resistance_levels', 'patterns', 'overall_signal', 
                                 'confidence', 'analysis_summary']
                
                missing_fields = [field for field in required_fields if field not in data]
                if missing_fields:
                    success = False
                    details += f", Missing fields: {missing_fields}"
                else:
                    details += f", Price: ${data['current_price']:.2f}, Signal: {data['overall_signal']}, Confidence: {data['confidence']}%"
                    
                    # Check if we have support/resistance levels
                    if len(data['support_resistance_levels']) > 0:
                        details += f", S/R Levels: {len(data['support_resistance_levels'])}"
                    
                    # Check if we have patterns
                    if len(data['patterns']) > 0:
                        details += f", Patterns: {len(data['patterns'])}"
            else:
                try:
                    error_data = response.json()
                    details += f", Error: {error_data.get('detail', 'Unknown error')}"
                except:
                    details += f", Raw response: {response.text[:200]}"
            
            self.log_test(f"Stock Analysis - {ticker} ({timeframe})", success, details)
            return success, response.json() if success else None
            
        except Exception as e:
            self.log_test(f"Stock Analysis - {ticker} ({timeframe})", False, str(e))
            return False, None

    def test_get_analyses(self):
        """Test get recent analyses endpoint"""
        try:
            response = requests.get(f"{self.api_url}/analyses?limit=5", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                details += f", Count: {len(data)} analyses"
                if len(data) > 0:
                    details += f", Latest: {data[0].get('ticker', 'Unknown')}"
            
            self.log_test("Get Recent Analyses", success, details)
            return success
        except Exception as e:
            self.log_test("Get Recent Analyses", False, str(e))
            return False

    def test_status_endpoints(self):
        """Test status check endpoints"""
        try:
            # Test POST status
            payload = {"client_name": "test_client"}
            response = requests.post(f"{self.api_url}/status", json=payload, timeout=10)
            success = response.status_code == 200
            details = f"POST Status: {response.status_code}"
            
            if success:
                # Test GET status
                response = requests.get(f"{self.api_url}/status", timeout=10)
                get_success = response.status_code == 200
                details += f", GET Status: {response.status_code}"
                if get_success:
                    data = response.json()
                    details += f", Status checks: {len(data)}"
                success = success and get_success
            
            self.log_test("Status Endpoints", success, details)
            return success
        except Exception as e:
            self.log_test("Status Endpoints", False, str(e))
            return False

    def test_invalid_ticker(self):
        """Test error handling with invalid ticker"""
        try:
            payload = {
                "ticker": "INVALID123",
                "timeframe": "Daily"
            }
            
            response = requests.post(f"{self.api_url}/analyze", json=payload, timeout=30)
            # Should return an error status
            success = response.status_code in [400, 422, 500]  # Any error status is expected
            details = f"Status: {response.status_code}"
            
            if response.status_code != 200:
                try:
                    error_data = response.json()
                    details += f", Error handled: {error_data.get('detail', 'Unknown error')}"
                except:
                    details += ", Error response received"
            
            self.log_test("Invalid Ticker Error Handling", success, details)
            return success
        except Exception as e:
            self.log_test("Invalid Ticker Error Handling", False, str(e))
            return False

    def run_comprehensive_tests(self):
        """Run all tests"""
        print("🚀 Starting Veridian Analytics API Tests")
        print("=" * 50)
        
        # Test basic connectivity
        if not self.test_api_root():
            print("❌ API root test failed - stopping tests")
            return False
        
        # Test status endpoints
        self.test_status_endpoints()
        
        # Test stock analysis with different tickers and timeframes
        test_cases = [
            ("AAPL", "Daily"),
            ("MSFT", "Weekly"), 
            ("TSLA", "Monthly"),
            ("AAPL", "4Hour"),
        ]
        
        analysis_success_count = 0
        for ticker, timeframe in test_cases:
            success, _ = self.test_stock_analysis(ticker, timeframe)
            if success:
                analysis_success_count += 1
            # Add delay between API calls to avoid rate limiting
            time.sleep(2)
        
        # Test get analyses (should have data now)
        self.test_get_analyses()
        
        # Test error handling
        self.test_invalid_ticker()
        
        # Print summary
        print("\n" + "=" * 50)
        print("📊 TEST SUMMARY")
        print("=" * 50)
        print(f"Total Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed}")
        print(f"Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        # Print failed tests
        failed_tests = [result for result in self.test_results if not result['success']]
        if failed_tests:
            print("\n❌ FAILED TESTS:")
            for test in failed_tests:
                print(f"  - {test['test']}: {test['details']}")
        
        # Critical analysis: At least 2 stock analyses should work
        critical_success = analysis_success_count >= 2
        if not critical_success:
            print(f"\n⚠️  CRITICAL: Only {analysis_success_count} stock analyses succeeded. Need at least 2 for basic functionality.")
        
        return critical_success and (self.tests_passed >= self.tests_run * 0.7)  # 70% pass rate

def main():
    tester = VeridianAnalyticsAPITester()
    success = tester.run_comprehensive_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())