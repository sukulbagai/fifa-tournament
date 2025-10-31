#!/bin/bash

echo "🧪 Testing FIFA Tournament App..."

# Test basic connectivity
echo "📡 Testing server connectivity..."
curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/
if [ $? -eq 0 ]; then
    echo "✅ Server is responding"
else
    echo "❌ Server connection failed"
    exit 1
fi

echo ""
echo "🎯 App is ready for testing!"
echo "🌐 Open http://localhost:3000 in your browser"
echo "📝 To test result submission:"
echo "   1. Setup teams and players"
echo "   2. Complete the draft"
echo "   3. Try logging match results"
echo ""
echo "🐛 Check browser console and server logs for any errors"
