import requests
import sys
import json
import time

class MonthlyBugFixTester:
    def __init__(self, base_url="https://veridian-charts.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.critical_failures = []

    def test_monthly_analysis(self, ticker):
        """Test Monthly timeframe analysis - THE MAIN BUG FIX"""
        print(f"\n🎯 Testing Monthly Analysis for {ticker}...")
        
        try:
            payload = {"ticker": ticker, "timeframe": "Monthly"}
            response = requests.post(f"{self.api_url}/analyze", json=payload, timeout=60)
            
            self.tests_run += 1
            
            if response.status_code == 200:
                data = response.json()
                
                # Verify no "Invalid API call" error
                if "Invalid API call" in str(data):
                    print(f"❌ {ticker} Monthly: Still getting 'Invalid API call' error!")
                    self.critical_failures.append(f"{ticker} Monthly: Invalid API call error persists")
                    return False
                
                # Verify response structure
                required_fields = ['ticker', 'timeframe', 'current_price', 'patterns', 'overall_signal']
                missing_fields = [field for field in required_fields if field not in data]
                
                if missing_fields:
                    print(f"❌ {ticker} Monthly: Missing fields: {missing_fields}")
                    self.critical_failures.append(f"{ticker} Monthly: Missing fields {missing_fields}")
                    return False
                
                # Verify pattern recognition
                patterns = data.get('patterns', [])
                if not patterns:
                    print(f"⚠️  {ticker} Monthly: No patterns identified")
                else:
                    pattern = patterns[0]
                    pattern_type = pattern.get('pattern_type', 'Unknown')
                    signal = pattern.get('signal', 'Unknown')
                    confidence = pattern.get('confidence', 0)
                    
                    print(f"✅ {ticker} Monthly: SUCCESS")
                    print(f"   📊 Pattern: {pattern_type}")
                    print(f"   📈 Signal: {signal} ({confidence}% confidence)")
                    print(f"   💰 Price: ${data.get('current_price', 0):.2f}")
                    
                    # Verify specific patterns mentioned in review
                    expected_patterns = ['Head and Shoulders', 'Descending Triangle', 'Triangle']
                    if any(expected in pattern_type for expected in expected_patterns):
                        print(f"   🎯 Expected pattern type found: {pattern_type}")
                
                self.tests_passed += 1
                return True
                
            else:
                print(f"❌ {ticker} Monthly: HTTP {response.status_code}")
                try:
                    error_data = response.json()
                    error_msg = error_data.get('detail', 'Unknown error')
                    print(f"   Error: {error_msg}")
                    
                    # Check for the specific error that was supposed to be fixed
                    if "Invalid API call" in error_msg and "TIME_SERIES_MONTHLY" in error_msg:
                        print(f"🚨 CRITICAL: The original bug is NOT FIXED!")
                        self.critical_failures.append(f"{ticker} Monthly: Original TIME_SERIES_MONTHLY error still occurs")
                    
                except:
                    print(f"   Raw error: {response.text[:200]}")
                
                self.critical_failures.append(f"{ticker} Monthly: HTTP {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ {ticker} Monthly: Exception - {str(e)}")
            self.critical_failures.append(f"{ticker} Monthly: Exception {str(e)}")
            return False

    def test_all_timeframes(self, ticker):
        """Test all timeframes for a ticker"""
        timeframes = ["Monthly", "Weekly", "Daily", "4Hour", "1Hour", "15minute"]
        results = {}
        
        print(f"\n📅 Testing all timeframes for {ticker}...")
        
        for timeframe in timeframes:
            try:
                payload = {"ticker": ticker, "timeframe": timeframe}
                response = requests.post(f"{self.api_url}/analyze", json=payload, timeout=60)
                
                self.tests_run += 1
                success = response.status_code == 200
                
                if success:
                    data = response.json()
                    patterns = data.get('patterns', [])
                    pattern_info = patterns[0].get('pattern_type', 'No pattern') if patterns else 'No pattern'
                    signal = data.get('overall_signal', 'Unknown')
                    
                    print(f"   ✅ {timeframe}: {pattern_info} - {signal}")
                    self.tests_passed += 1
                    results[timeframe] = True
                else:
                    print(f"   ❌ {timeframe}: HTTP {response.status_code}")
                    results[timeframe] = False
                    
                time.sleep(2)  # Rate limiting
                
            except Exception as e:
                print(f"   ❌ {timeframe}: Exception - {str(e)}")
                results[timeframe] = False
        
        return results

    def verify_expected_results(self):
        """Verify the specific results mentioned in the review request"""
        print(f"\n🔍 Verifying Expected Results from Review Request...")
        
        expected_results = [
            {"ticker": "AAPL", "timeframe": "Monthly", "expected_pattern": "Descending Triangle", "expected_signal": "PUT"},
            {"ticker": "TSLA", "timeframe": "Weekly", "expected_pattern": "Head and Shoulders", "expected_signal": "PUT"},
            {"ticker": "NVDA", "timeframe": "Daily", "expected_pattern": "Head and Shoulders", "expected_signal": "PUT"}
        ]
        
        verification_results = []
        
        for expected in expected_results:
            ticker = expected["ticker"]
            timeframe = expected["timeframe"]
            expected_pattern = expected["expected_pattern"]
            expected_signal = expected["expected_signal"]
            
            print(f"\n🎯 Verifying {ticker} {timeframe} (expecting {expected_pattern}, {expected_signal})...")
            
            try:
                payload = {"ticker": ticker, "timeframe": timeframe}
                response = requests.post(f"{self.api_url}/analyze", json=payload, timeout=60)
                
                if response.status_code == 200:
                    data = response.json()
                    patterns = data.get('patterns', [])
                    
                    if patterns:
                        actual_pattern = patterns[0].get('pattern_type', '')
                        actual_signal = patterns[0].get('signal', '')
                        confidence = patterns[0].get('confidence', 0)
                        
                        pattern_match = expected_pattern.lower() in actual_pattern.lower()
                        signal_match = expected_signal.upper() == actual_signal.upper()
                        
                        print(f"   📊 Actual: {actual_pattern} - {actual_signal} ({confidence}%)")
                        print(f"   🎯 Pattern Match: {'✅' if pattern_match else '❌'}")
                        print(f"   📈 Signal Match: {'✅' if signal_match else '❌'}")
                        
                        verification_results.append({
                            'ticker': ticker,
                            'timeframe': timeframe,
                            'pattern_match': pattern_match,
                            'signal_match': signal_match,
                            'actual_pattern': actual_pattern,
                            'actual_signal': actual_signal,
                            'confidence': confidence
                        })
                    else:
                        print(f"   ❌ No patterns found")
                        verification_results.append({
                            'ticker': ticker,
                            'timeframe': timeframe,
                            'pattern_match': False,
                            'signal_match': False,
                            'error': 'No patterns found'
                        })
                else:
                    print(f"   ❌ HTTP {response.status_code}")
                    verification_results.append({
                        'ticker': ticker,
                        'timeframe': timeframe,
                        'pattern_match': False,
                        'signal_match': False,
                        'error': f'HTTP {response.status_code}'
                    })
                    
                time.sleep(3)  # Longer delay for verification tests
                
            except Exception as e:
                print(f"   ❌ Exception: {str(e)}")
                verification_results.append({
                    'ticker': ticker,
                    'timeframe': timeframe,
                    'pattern_match': False,
                    'signal_match': False,
                    'error': str(e)
                })
        
        return verification_results

def main():
    print("🚀 VERIDIAN ANALYTICS - MONTHLY BUG FIX VERIFICATION")
    print("=" * 70)
    print("Testing the critical Alpha Vantage Monthly timeframe bug fix...")
    
    tester = MonthlyBugFixTester()
    
    # Test 1: Critical Monthly Analysis (the main bug)
    print("\n🎯 PHASE 1: MONTHLY TIMEFRAME BUG FIX VERIFICATION")
    print("-" * 50)
    
    critical_tickers = ["AAPL", "TSLA", "NVDA"]
    monthly_success_count = 0
    
    for ticker in critical_tickers:
        success = tester.test_monthly_analysis(ticker)
        if success:
            monthly_success_count += 1
        time.sleep(3)  # Rate limiting
    
    # Test 2: All timeframes for AAPL
    print("\n📅 PHASE 2: ALL TIMEFRAMES VERIFICATION")
    print("-" * 50)
    timeframe_results = tester.test_all_timeframes("AAPL")
    
    # Test 3: Verify expected results from review request
    print("\n🔍 PHASE 3: EXPECTED RESULTS VERIFICATION")
    print("-" * 50)
    verification_results = tester.verify_expected_results()
    
    # Final Assessment
    print("\n" + "=" * 70)
    print("🏆 FINAL BUG FIX ASSESSMENT")
    print("=" * 70)
    
    monthly_success_rate = monthly_success_count / len(critical_tickers)
    overall_success_rate = tester.tests_passed / tester.tests_run if tester.tests_run > 0 else 0
    
    print(f"\n📊 RESULTS SUMMARY:")
    print(f"   Monthly Analysis Success: {monthly_success_count}/{len(critical_tickers)} ({monthly_success_rate:.1%})")
    print(f"   Overall Test Success: {tester.tests_passed}/{tester.tests_run} ({overall_success_rate:.1%})")
    
    # Timeframe breakdown
    timeframe_success = sum(1 for success in timeframe_results.values() if success)
    print(f"   Timeframe Coverage: {timeframe_success}/{len(timeframe_results)} timeframes working")
    
    # Expected results verification
    pattern_matches = sum(1 for result in verification_results if result.get('pattern_match', False))
    signal_matches = sum(1 for result in verification_results if result.get('signal_match', False))
    print(f"   Expected Pattern Matches: {pattern_matches}/{len(verification_results)}")
    print(f"   Expected Signal Matches: {signal_matches}/{len(verification_results)}")
    
    # Critical failures
    if tester.critical_failures:
        print(f"\n❌ CRITICAL FAILURES:")
        for failure in tester.critical_failures:
            print(f"   - {failure}")
    
    # Final verdict
    monthly_bug_fixed = monthly_success_count >= 2  # At least 2 out of 3 should work
    no_critical_failures = len(tester.critical_failures) == 0
    good_overall_rate = overall_success_rate >= 0.8
    
    print(f"\n🎯 BUG FIX VERDICT:")
    if monthly_bug_fixed and no_critical_failures and good_overall_rate:
        print("   ✅ BUG FIX SUCCESSFUL - Monthly timeframe is working!")
        print("   ✅ No critical API errors detected")
        print("   ✅ System is functioning as expected")
        return 0
    else:
        print("   ❌ BUG FIX INCOMPLETE - Issues remain:")
        if not monthly_bug_fixed:
            print("     - Monthly timeframe still has issues")
        if not no_critical_failures:
            print("     - Critical failures detected")
        if not good_overall_rate:
            print("     - Overall success rate too low")
        return 1

if __name__ == "__main__":
    sys.exit(main())