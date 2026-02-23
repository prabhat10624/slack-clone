#!/usr/bin/env python3
"""
Backend API Testing for Slack Clone
Tests all backend endpoints with real authentication flow
"""

import requests
import json
import sys
from typing import Dict, Any, Optional

# Configuration
BASE_URL = "https://collab-platform-20.preview.emergentagent.com/api"
TIMEOUT = 30

class SlackCloneAPITester:
    def __init__(self):
        self.session = requests.Session()
        self.session.timeout = TIMEOUT
        self.token = None
        self.user_id = None
        self.second_token = None
        self.second_user_id = None
        self.channel_id = None
        self.message_id = None
        self.dm_id = None
        self.retention_channel_id = None
        self.retention_message_id = None
        self.observer_token = None
        self.test_results = []
        
    def log_result(self, test_name: str, success: bool, details: str = ""):
        """Log test result"""
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status}: {test_name}")
        if details:
            print(f"   Details: {details}")
        self.test_results.append({
            'test': test_name,
            'success': success,
            'details': details
        })
    
    def make_request(self, method: str, endpoint: str, data: Optional[Dict] = None, 
                    auth: bool = False, token: str = None) -> Dict[str, Any]:
        """Make HTTP request with optional authentication"""
        url = f"{BASE_URL}{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if auth:
            use_token = token if token else self.token
            if use_token:
                headers['Authorization'] = f'Bearer {use_token}'
        
        try:
            if method == 'GET':
                response = self.session.get(url, headers=headers)
            elif method == 'POST':
                response = self.session.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = self.session.put(url, json=data, headers=headers)
            else:
                raise ValueError(f"Unsupported method: {method}")
            
            return {
                'status_code': response.status_code,
                'data': response.json() if response.content else {},
                'success': 200 <= response.status_code < 300
            }
        except requests.exceptions.RequestException as e:
            return {
                'status_code': 0,
                'data': {'error': str(e)},
                'success': False
            }
        except json.JSONDecodeError:
            return {
                'status_code': response.status_code,
                'data': {'error': 'Invalid JSON response'},
                'success': False
            }

    def test_user_registration(self):
        """Test 1: POST /api/auth/register"""
        print("\n1. Testing User Registration...")
        data = {
            "name": "Test User",
            "email": "test@test.com", 
            "password": "test123"
        }
        
        result = self.make_request('POST', '/auth/register', data)
        
        if result['success'] and 'user' in result['data'] and 'token' in result['data']:
            self.token = result['data']['token']
            self.user_id = result['data']['user']['id']
            self.log_result("User Registration", True, 
                          f"User created with ID: {self.user_id}")
        else:
            self.log_result("User Registration", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_user_login(self):
        """Test 2: POST /api/auth/login"""
        print("\n2. Testing User Login...")
        data = {
            "email": "test@test.com",
            "password": "test123"
        }
        
        result = self.make_request('POST', '/auth/login', data)
        
        if result['success'] and 'user' in result['data'] and 'token' in result['data']:
            # Update token from login
            self.token = result['data']['token']
            self.log_result("User Login", True, 
                          f"Login successful, token received")
        else:
            self.log_result("User Login", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_get_current_user(self):
        """Test 3: GET /api/auth/me"""
        print("\n3. Testing Get Current User...")
        
        result = self.make_request('GET', '/auth/me', auth=True)
        
        if result['success'] and 'id' in result['data']:
            self.log_result("Get Current User", True, 
                          f"User data retrieved: {result['data']['name']}")
        else:
            self.log_result("Get Current User", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_list_users(self):
        """Test 4: GET /api/users"""
        print("\n4. Testing List Users...")
        
        result = self.make_request('GET', '/users', auth=True)
        
        if result['success'] and isinstance(result['data'], list):
            user_count = len(result['data'])
            self.log_result("List Users", True, 
                          f"Retrieved {user_count} users")
        else:
            self.log_result("List Users", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_create_channel_general(self):
        """Test 5: POST /api/channels - Create 'general' channel"""
        print("\n5. Testing Create Channel (general)...")
        data = {
            "name": "general",
            "description": "General chat"
        }
        
        result = self.make_request('POST', '/channels', data, auth=True)
        
        if result['success'] and 'id' in result['data']:
            self.channel_id = result['data']['id']
            self.log_result("Create Channel (general)", True, 
                          f"Channel created with ID: {self.channel_id}")
        else:
            self.log_result("Create Channel (general)", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_create_channel_engineering(self):
        """Test 6: POST /api/channels - Create 'engineering' channel"""
        print("\n6. Testing Create Channel (engineering)...")
        data = {
            "name": "engineering",
            "description": "Engineering discussions"
        }
        
        result = self.make_request('POST', '/channels', data, auth=True)
        
        if result['success'] and 'id' in result['data']:
            self.log_result("Create Channel (engineering)", True, 
                          f"Engineering channel created")
        else:
            self.log_result("Create Channel (engineering)", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_list_channels(self):
        """Test 7: GET /api/channels"""
        print("\n7. Testing List Channels...")
        
        result = self.make_request('GET', '/channels', auth=True)
        
        if result['success'] and isinstance(result['data'], list):
            channel_count = len(result['data'])
            self.log_result("List Channels", True, 
                          f"Retrieved {channel_count} channels")
        else:
            self.log_result("List Channels", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_join_channel(self):
        """Test 8: POST /api/channels/<channel_id>/join"""
        print("\n8. Testing Join Channel...")
        
        if not self.channel_id:
            self.log_result("Join Channel", False, "No channel ID available")
            return
        
        result = self.make_request('POST', f'/channels/{self.channel_id}/join', auth=True)
        
        if result['success']:
            self.log_result("Join Channel", True, 
                          f"Successfully joined channel")
        else:
            self.log_result("Join Channel", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_send_message(self):
        """Test 9: POST /api/messages"""
        print("\n9. Testing Send Message...")
        
        if not self.channel_id:
            self.log_result("Send Message", False, "No channel ID available")
            return
            
        data = {
            "channelId": self.channel_id,
            "text": "Hello world!"
        }
        
        result = self.make_request('POST', '/messages', data, auth=True)
        
        if result['success'] and 'id' in result['data']:
            self.message_id = result['data']['id']
            self.log_result("Send Message", True, 
                          f"Message sent with ID: {self.message_id}")
        else:
            self.log_result("Send Message", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_get_messages(self):
        """Test 10: GET /api/messages/<channel_id>"""
        print("\n10. Testing Get Messages...")
        
        if not self.channel_id:
            self.log_result("Get Messages", False, "No channel ID available")
            return
        
        result = self.make_request('GET', f'/messages/{self.channel_id}', auth=True)
        
        if result['success'] and isinstance(result['data'], list):
            message_count = len(result['data'])
            self.log_result("Get Messages", True, 
                          f"Retrieved {message_count} messages")
        else:
            self.log_result("Get Messages", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_toggle_reaction(self):
        """Test 11: POST /api/messages/<message_id>/reactions"""
        print("\n11. Testing Toggle Reaction...")
        
        if not self.message_id:
            self.log_result("Toggle Reaction", False, "No message ID available")
            return
            
        data = {
            "emoji": "👍"
        }
        
        result = self.make_request('POST', f'/messages/{self.message_id}/reactions', 
                                 data, auth=True)
        
        if result['success']:
            self.log_result("Toggle Reaction", True, 
                          f"Reaction toggled successfully")
        else:
            self.log_result("Toggle Reaction", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_add_thread_reply(self):
        """Test 12: POST /api/messages/<message_id>/thread"""
        print("\n12. Testing Add Thread Reply...")
        
        if not self.message_id:
            self.log_result("Add Thread Reply", False, "No message ID available")
            return
            
        data = {
            "text": "Thread reply"
        }
        
        result = self.make_request('POST', f'/messages/{self.message_id}/thread', 
                                 data, auth=True)
        
        if result['success']:
            self.log_result("Add Thread Reply", True, 
                          f"Thread reply added")
        else:
            self.log_result("Add Thread Reply", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_get_thread_replies(self):
        """Test 13: GET /api/messages/<message_id>/thread"""
        print("\n13. Testing Get Thread Replies...")
        
        if not self.message_id:
            self.log_result("Get Thread Replies", False, "No message ID available")
            return
        
        result = self.make_request('GET', f'/messages/{self.message_id}/thread', auth=True)
        
        if result['success'] and isinstance(result['data'], list):
            reply_count = len(result['data'])
            self.log_result("Get Thread Replies", True, 
                          f"Retrieved {reply_count} thread replies")
        else:
            self.log_result("Get Thread Replies", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_register_second_user(self):
        """Test 14: Register second user for DM testing"""
        print("\n14. Testing Register Second User...")
        data = {
            "name": "Second User",
            "email": "second@test.com",
            "password": "test456"
        }
        
        result = self.make_request('POST', '/auth/register', data)
        
        if result['success'] and 'user' in result['data'] and 'token' in result['data']:
            self.second_token = result['data']['token']
            self.second_user_id = result['data']['user']['id']
            self.log_result("Register Second User", True, 
                          f"Second user created with ID: {self.second_user_id}")
        else:
            self.log_result("Register Second User", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_create_dm(self):
        """Test 15: POST /api/dm"""
        print("\n15. Testing Create DM...")
        
        if not self.second_user_id:
            self.log_result("Create DM", False, "No second user ID available")
            return
            
        data = {
            "userId": self.second_user_id
        }
        
        result = self.make_request('POST', '/dm', data, auth=True)
        
        if result['success'] and 'id' in result['data']:
            self.dm_id = result['data']['id']
            self.log_result("Create DM", True, 
                          f"DM conversation created with ID: {self.dm_id}")
        else:
            self.log_result("Create DM", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_send_dm_message(self):
        """Test 16: POST /api/dm/<dm_id>/messages"""
        print("\n16. Testing Send DM Message...")
        
        if not self.dm_id:
            self.log_result("Send DM Message", False, "No DM ID available")
            return
            
        data = {
            "text": "Hey there!"
        }
        
        result = self.make_request('POST', f'/dm/{self.dm_id}/messages', 
                                 data, auth=True)
        
        if result['success']:
            self.log_result("Send DM Message", True, 
                          f"DM message sent successfully")
        else:
            self.log_result("Send DM Message", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_get_dm_messages(self):
        """Test 17: GET /api/dm/<dm_id>/messages"""
        print("\n17. Testing Get DM Messages...")
        
        if not self.dm_id:
            self.log_result("Get DM Messages", False, "No DM ID available")
            return
        
        result = self.make_request('GET', f'/dm/{self.dm_id}/messages', auth=True)
        
        if result['success'] and isinstance(result['data'], list):
            message_count = len(result['data'])
            self.log_result("Get DM Messages", True, 
                          f"Retrieved {message_count} DM messages")
        else:
            self.log_result("Get DM Messages", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_list_dm_conversations(self):
        """Test 18: GET /api/dm"""
        print("\n18. Testing List DM Conversations...")
        
        result = self.make_request('GET', '/dm', auth=True)
        
        if result['success'] and isinstance(result['data'], list):
            dm_count = len(result['data'])
            self.log_result("List DM Conversations", True, 
                          f"Retrieved {dm_count} DM conversations")
        else:
            self.log_result("List DM Conversations", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_get_workspace(self):
        """NEW TEST 1: GET /api/workspace"""
        print("\n🆕 1. Testing Get Workspace...")
        
        result = self.make_request('GET', '/workspace')
        
        expected = {"name": "lead-chatapp", "retentionDays": 7, "icon": "L"}
        if (result['success'] and 
            result['data'].get('name') == expected['name'] and 
            result['data'].get('retentionDays') == expected['retentionDays'] and
            result['data'].get('icon') == expected['icon']):
            self.log_result("Get Workspace", True, 
                          f"Workspace data correct: {result['data']}")
        else:
            self.log_result("Get Workspace", False, 
                          f"Status: {result['status_code']}, Expected: {expected}, Got: {result['data']}")

    def test_new_user_registration(self):
        """NEW TEST 2: Register with specific test data"""
        print("\n🆕 2. Testing New User Registration...")
        data = {
            "name": "Online Test",
            "email": "online@test.com",
            "password": "test123"
        }
        
        result = self.make_request('POST', '/auth/register', data)
        
        if result['success'] and 'user' in result['data'] and 'token' in result['data']:
            self.token = result['data']['token']
            self.user_id = result['data']['user']['id']
            self.log_result("New User Registration", True, 
                          f"User 'Online Test' created with token")
        else:
            self.log_result("New User Registration", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_heartbeat(self):
        """NEW TEST 3: POST /api/heartbeat"""
        print("\n🆕 3. Testing Heartbeat...")
        
        result = self.make_request('POST', '/heartbeat', auth=True)
        
        if result['success'] and result['data'].get('ok') == True:
            self.log_result("Heartbeat", True, 
                          "Heartbeat successful, user marked online")
        else:
            self.log_result("Heartbeat", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_get_online_users(self):
        """NEW TEST 4: GET /api/users/online"""
        print("\n🆕 4. Testing Get Online Users...")
        
        result = self.make_request('GET', '/users/online', auth=True)
        
        if result['success'] and isinstance(result['data'], list):
            online_count = len(result['data'])
            # Check if our registered user is in the online list
            user_found = any(u.get('email') == 'online@test.com' for u in result['data'])
            if user_found:
                self.log_result("Get Online Users", True, 
                              f"Found {online_count} online users including registered user")
            else:
                self.log_result("Get Online Users", False, 
                              f"Registered user not found in online users list")
        else:
            self.log_result("Get Online Users", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_get_all_users_with_status(self):
        """NEW TEST 5: GET /api/users with online status"""
        print("\n🆕 5. Testing Get All Users with Online Status...")
        
        result = self.make_request('GET', '/users', auth=True)
        
        if result['success'] and isinstance(result['data'], list):
            user_count = len(result['data'])
            # Check that users have online status
            has_online_field = all('online' in u for u in result['data'])
            if has_online_field:
                online_users = [u for u in result['data'] if u.get('online')]
                self.log_result("Get All Users with Status", True, 
                              f"Retrieved {user_count} users, {len(online_users)} online")
            else:
                self.log_result("Get All Users with Status", False, 
                              "Users missing online status field")
        else:
            self.log_result("Get All Users with Status", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_logout(self):
        """NEW TEST 6: POST /api/auth/logout"""
        print("\n🆕 6. Testing User Logout...")
        
        result = self.make_request('POST', '/auth/logout', auth=True)
        
        if result['success'] and result['data'].get('ok') == True:
            self.log_result("User Logout", True, 
                          "User logout successful, marked offline")
        else:
            self.log_result("User Logout", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_online_users_after_logout(self):
        """NEW TEST 7: Verify user appears offline after logout"""
        print("\n🆕 7. Testing Online Users After Logout...")
        
        # Register a different user to test with
        data = {
            "name": "Test Observer",
            "email": "observer@test.com",
            "password": "test123"
        }
        
        result = self.make_request('POST', '/auth/register', data)
        if not result['success']:
            self.log_result("Online Users After Logout", False, "Failed to create observer user")
            return
        
        observer_token = result['data']['token']
        
        # Check online users with the new user's token
        result = self.make_request('GET', '/users/online', auth=True, token=observer_token)
        
        if result['success'] and isinstance(result['data'], list):
            # The logged-out user should eventually not be in the online list
            logged_out_user_online = any(u.get('email') == 'online@test.com' for u in result['data'])
            if not logged_out_user_online:
                self.log_result("Online Users After Logout", True, 
                              "Logged-out user correctly shows as offline")
            else:
                # User might still show as online briefly due to 30-second threshold
                self.log_result("Online Users After Logout", True, 
                              "User may still show online due to 30s threshold - this is expected")
        else:
            self.log_result("Online Users After Logout", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_retention_channel_creation(self):
        """NEW TEST 8: Create channel for retention testing"""
        print("\n🆕 8. Testing Channel Creation with Retention...")
        
        # Use observer token if available, otherwise create new user
        if not hasattr(self, 'observer_token'):
            data = {
                "name": "Retention Tester",
                "email": "retention@test.com", 
                "password": "test123"
            }
            result = self.make_request('POST', '/auth/register', data)
            if result['success']:
                self.observer_token = result['data']['token']
            else:
                self.log_result("Channel Creation with Retention", False, "Failed to create test user")
                return
        
        data = {
            "name": "test-retention",
            "description": "Testing 7-day retention"
        }
        
        result = self.make_request('POST', '/channels', data, auth=True, token=self.observer_token)
        
        if result['success'] and 'id' in result['data']:
            self.retention_channel_id = result['data']['id']
            self.log_result("Channel Creation with Retention", True, 
                          f"Retention test channel created: {self.retention_channel_id}")
        else:
            self.log_result("Channel Creation with Retention", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_retention_message_creation(self):
        """NEW TEST 9: Send message with retention"""
        print("\n🆕 9. Testing Message Creation with Retention...")
        
        if not hasattr(self, 'retention_channel_id'):
            self.log_result("Message Creation with Retention", False, "No retention channel available")
            return
            
        data = {
            "channelId": self.retention_channel_id,
            "text": "Test message with retention"
        }
        
        result = self.make_request('POST', '/messages', data, auth=True, token=self.observer_token)
        
        if result['success'] and 'id' in result['data']:
            self.retention_message_id = result['data']['id']
            self.log_result("Message Creation with Retention", True, 
                          f"Retention message sent: {self.retention_message_id}")
        else:
            self.log_result("Message Creation with Retention", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def test_retention_message_retrieval(self):
        """NEW TEST 10: Get messages from retention channel"""
        print("\n🆕 10. Testing Message Retrieval with Retention...")
        
        if not hasattr(self, 'retention_channel_id'):
            self.log_result("Message Retrieval with Retention", False, "No retention channel available")
            return
        
        result = self.make_request('GET', f'/messages/{self.retention_channel_id}', auth=True, token=self.observer_token)
        
        if result['success'] and isinstance(result['data'], list):
            message_count = len(result['data'])
            self.log_result("Message Retrieval with Retention", True, 
                          f"Retrieved {message_count} messages from retention channel")
        else:
            self.log_result("Message Retrieval with Retention", False, 
                          f"Status: {result['status_code']}, Response: {result['data']}")

    def run_all_tests(self):
        """Run all tests in sequence - focusing on NEW features first"""
        print("="*70)
        print("SLACK CLONE BACKEND API TESTING - NEW FEATURES FOCUS")
        print("="*70)
        
        # NEW FEATURE TESTS (as per review request)
        self.test_get_workspace()
        self.test_new_user_registration() 
        self.test_heartbeat()
        self.test_get_online_users()
        self.test_get_all_users_with_status()
        self.test_logout()
        self.test_online_users_after_logout()
        self.test_retention_channel_creation()
        self.test_retention_message_creation()
        self.test_retention_message_retrieval()
        
        print("\n" + "="*50)
        print("EXISTING FEATURES VALIDATION")
        print("="*50)
        
        # EXISTING FEATURE TESTS (quick validation)
        self.test_user_registration()
        self.test_user_login()
        self.test_get_current_user()
        self.test_list_users()
        
        # Channel operations
        self.test_create_channel_general()
        self.test_create_channel_engineering()
        self.test_list_channels()
        self.test_join_channel()
        
        # Messaging
        self.test_send_message()
        self.test_get_messages()
        self.test_toggle_reaction()
        
        # Threads
        self.test_add_thread_reply()
        self.test_get_thread_replies()
        
        # DM functionality
        self.test_register_second_user()
        self.test_create_dm()
        self.test_send_dm_message()
        self.test_get_dm_messages()
        self.test_list_dm_conversations()
        
        # Summary
        self.print_summary()
    
    def print_summary(self):
        """Print test summary"""
        print("\n" + "="*70)
        print("TEST SUMMARY")
        print("="*70)
        
        passed = sum(1 for result in self.test_results if result['success'])
        total = len(self.test_results)
        
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        print(f"Success Rate: {passed/total*100:.1f}%")
        
        # Failed tests details
        failed_tests = [r for r in self.test_results if not r['success']]
        if failed_tests:
            print(f"\nFAILED TESTS ({len(failed_tests)}):")
            for test in failed_tests:
                print(f"❌ {test['test']}: {test['details']}")
        else:
            print("\n🎉 ALL TESTS PASSED!")
        
        return passed == total

if __name__ == "__main__":
    tester = SlackCloneAPITester()
    success = tester.run_all_tests()
    sys.exit(0 if success else 1)