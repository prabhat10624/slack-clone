#!/usr/bin/env python3

import requests
import json
from datetime import datetime

# Base URL for the backend API
BASE_URL = "https://collab-platform-20.preview.emergentagent.com/api"

def test_unread_message_tracking():
    """
    Test the complete unread message tracking system for channels and DMs
    """
    print("🧪 Testing Unread Message Tracking System")
    print("=" * 60)
    
    # Test data
    user_a_data = {
        "name": "Unread Tester A",
        "email": "unreada@test.com", 
        "password": "test123"
    }
    
    user_b_data = {
        "name": "Unread Tester B",
        "email": "unreadb@test.com",
        "password": "test123"
    }
    
    channel_data = {
        "name": "unread-test",
        "description": "Testing unreads"
    }
    
    try:
        # Step 1: Register User A
        print("\n1. Registering User A...")
        response = requests.post(f"{BASE_URL}/auth/register", json=user_a_data)
        if response.status_code == 200:
            user_a_result = response.json()
            token_a = user_a_result["token"]
            user_a_id = user_a_result["user"]["id"]
            print(f"✅ User A registered successfully. ID: {user_a_id}")
        else:
            print(f"❌ User A registration failed: {response.status_code} - {response.text}")
            return False
        
        # Step 2: Register User B
        print("\n2. Registering User B...")
        response = requests.post(f"{BASE_URL}/auth/register", json=user_b_data)
        if response.status_code == 200:
            user_b_result = response.json()
            token_b = user_b_result["token"]
            user_b_id = user_b_result["user"]["id"]
            print(f"✅ User B registered successfully. ID: {user_b_id}")
        else:
            print(f"❌ User B registration failed: {response.status_code} - {response.text}")
            return False
        
        # Step 3: Create channel with User A
        print("\n3. Creating 'unread-test' channel with User A...")
        headers_a = {"Authorization": f"Bearer {token_a}"}
        response = requests.post(f"{BASE_URL}/channels", json=channel_data, headers=headers_a)
        if response.status_code == 200:
            channel_result = response.json()
            channel_id = channel_result["id"]
            print(f"✅ Channel created successfully. ID: {channel_id}")
        else:
            print(f"❌ Channel creation failed: {response.status_code} - {response.text}")
            return False
        
        # Step 4: User B joins the channel
        print("\n4. User B joining the channel...")
        headers_b = {"Authorization": f"Bearer {token_b}"}
        response = requests.post(f"{BASE_URL}/channels/{channel_id}/join", headers=headers_b)
        if response.status_code == 200:
            print("✅ User B joined the channel successfully")
        else:
            print(f"❌ User B join failed: {response.status_code} - {response.text}")
            return False
        
        # Step 5: Check initial unread count for User B (should be 0)
        print("\n5. Checking initial unread count for User B...")
        response = requests.get(f"{BASE_URL}/channels", headers=headers_b)
        if response.status_code == 200:
            channels = response.json()
            test_channel = next((ch for ch in channels if ch["id"] == channel_id), None)
            if test_channel:
                initial_unread = test_channel["unread"]
                print(f"✅ Initial unread count: {initial_unread} (expected: 0)")
                if initial_unread != 0:
                    print(f"⚠️  WARNING: Expected 0 unread messages but got {initial_unread}")
            else:
                print("❌ Channel not found in User B's channel list")
                return False
        else:
            print(f"❌ Failed to get channels for User B: {response.status_code} - {response.text}")
            return False
        
        # Step 6: User A sends first message
        print("\n6. User A sending first message...")
        message1_data = {"channelId": channel_id, "text": "Message from A"}
        response = requests.post(f"{BASE_URL}/messages", json=message1_data, headers=headers_a)
        if response.status_code == 200:
            message1_result = response.json()
            message1_id = message1_result["id"]
            print(f"✅ First message sent successfully. ID: {message1_id}")
        else:
            print(f"❌ First message failed: {response.status_code} - {response.text}")
            return False
        
        # Step 7: User A sends second message
        print("\n7. User A sending second message...")
        message2_data = {"channelId": channel_id, "text": "Second from A"}
        response = requests.post(f"{BASE_URL}/messages", json=message2_data, headers=headers_a)
        if response.status_code == 200:
            message2_result = response.json()
            message2_id = message2_result["id"]
            print(f"✅ Second message sent successfully. ID: {message2_id}")
        else:
            print(f"❌ Second message failed: {response.status_code} - {response.text}")
            return False
        
        # Step 8: Check unread count for User B (should be 2)
        print("\n8. Checking unread count for User B after 2 messages...")
        response = requests.get(f"{BASE_URL}/channels", headers=headers_b)
        if response.status_code == 200:
            channels = response.json()
            test_channel = next((ch for ch in channels if ch["id"] == channel_id), None)
            if test_channel:
                unread_count = test_channel["unread"]
                print(f"✅ Unread count after 2 messages: {unread_count} (expected: 2)")
                if unread_count != 2:
                    print(f"❌ CRITICAL: Expected 2 unread messages but got {unread_count}")
                    return False
            else:
                print("❌ Channel not found in User B's channel list")
                return False
        else:
            print(f"❌ Failed to get channels for User B: {response.status_code} - {response.text}")
            return False
        
        # Step 9: User B marks channel as read
        print("\n9. User B marking channel as read...")
        response = requests.post(f"{BASE_URL}/channels/{channel_id}/read", headers=headers_b)
        if response.status_code == 200:
            print("✅ Channel marked as read successfully")
        else:
            print(f"❌ Mark as read failed: {response.status_code} - {response.text}")
            return False
        
        # Step 10: Check unread count for User B (should be 0)
        print("\n10. Checking unread count for User B after marking as read...")
        response = requests.get(f"{BASE_URL}/channels", headers=headers_b)
        if response.status_code == 200:
            channels = response.json()
            test_channel = next((ch for ch in channels if ch["id"] == channel_id), None)
            if test_channel:
                final_unread = test_channel["unread"]
                print(f"✅ Unread count after marking read: {final_unread} (expected: 0)")
                if final_unread != 0:
                    print(f"❌ CRITICAL: Expected 0 unread messages but got {final_unread}")
                    return False
            else:
                print("❌ Channel not found in User B's channel list")
                return False
        else:
            print(f"❌ Failed to get channels for User B: {response.status_code} - {response.text}")
            return False
        
        print("\n" + "="*60)
        print("🎉 CHANNEL UNREAD TRACKING TESTS PASSED!")
        print("="*60)
        
        # Now test DM unread tracking
        print("\n🧪 Testing DM Unread Message Tracking")
        print("=" * 60)
        
        # Step 11: User A creates DM with User B
        print("\n11. User A creating DM with User B...")
        dm_data = {"userId": user_b_id}
        response = requests.post(f"{BASE_URL}/dm", json=dm_data, headers=headers_a)
        if response.status_code == 200:
            dm_result = response.json()
            dm_id = dm_result["id"]
            print(f"✅ DM created successfully. ID: {dm_id}")
        else:
            print(f"❌ DM creation failed: {response.status_code} - {response.text}")
            return False
        
        # Step 12: User A sends DM message
        print("\n12. User A sending DM message...")
        dm_message_data = {"text": "DM from A"}
        response = requests.post(f"{BASE_URL}/dm/{dm_id}/messages", json=dm_message_data, headers=headers_a)
        if response.status_code == 200:
            dm_message_result = response.json()
            dm_message_id = dm_message_result["id"]
            print(f"✅ DM message sent successfully. ID: {dm_message_id}")
        else:
            print(f"❌ DM message failed: {response.status_code} - {response.text}")
            return False
        
        # Step 13: Check DM unread count for User B (should be 1)
        print("\n13. Checking DM unread count for User B...")
        response = requests.get(f"{BASE_URL}/dm", headers=headers_b)
        if response.status_code == 200:
            dms = response.json()
            test_dm = next((dm for dm in dms if dm["id"] == dm_id), None)
            if test_dm:
                dm_unread_count = test_dm["unread"]
                print(f"✅ DM unread count: {dm_unread_count} (expected: 1)")
                if dm_unread_count != 1:
                    print(f"❌ CRITICAL: Expected 1 unread DM but got {dm_unread_count}")
                    return False
            else:
                print("❌ DM not found in User B's DM list")
                return False
        else:
            print(f"❌ Failed to get DMs for User B: {response.status_code} - {response.text}")
            return False
        
        # Step 14: User B marks DM as read
        print("\n14. User B marking DM as read...")
        response = requests.post(f"{BASE_URL}/dm/{dm_id}/read", headers=headers_b)
        if response.status_code == 200:
            print("✅ DM marked as read successfully")
        else:
            print(f"❌ DM mark as read failed: {response.status_code} - {response.text}")
            return False
        
        # Step 15: Check DM unread count for User B (should be 0)
        print("\n15. Checking DM unread count for User B after marking as read...")
        response = requests.get(f"{BASE_URL}/dm", headers=headers_b)
        if response.status_code == 200:
            dms = response.json()
            test_dm = next((dm for dm in dms if dm["id"] == dm_id), None)
            if test_dm:
                final_dm_unread = test_dm["unread"]
                print(f"✅ DM unread count after marking read: {final_dm_unread} (expected: 0)")
                if final_dm_unread != 0:
                    print(f"❌ CRITICAL: Expected 0 unread DMs but got {final_dm_unread}")
                    return False
            else:
                print("❌ DM not found in User B's DM list")
                return False
        else:
            print(f"❌ Failed to get DMs for User B: {response.status_code} - {response.text}")
            return False
        
        print("\n" + "="*60)
        print("🎉 ALL UNREAD TRACKING TESTS PASSED!")
        print("✅ Channel unread tracking: WORKING")
        print("✅ DM unread tracking: WORKING")
        print("✅ Mark as read functionality: WORKING")
        print("="*60)
        
        return True
        
    except Exception as e:
        print(f"\n❌ CRITICAL ERROR during testing: {str(e)}")
        return False

def main():
    """Run the unread message tracking tests"""
    success = test_unread_message_tracking()
    
    if success:
        print(f"\n🎯 TEST SUMMARY: ALL TESTS PASSED")
        print("The unread message tracking system is fully functional!")
        exit(0)
    else:
        print(f"\n💥 TEST SUMMARY: TESTS FAILED")
        print("There are issues with the unread message tracking system.")
        exit(1)

if __name__ == "__main__":
    main()