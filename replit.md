# elweshaq - WhatsApp Bot Pairing

## Project Overview
This is a WhatsApp bot pairing application that generates pair codes and QR codes for linking WhatsApp devices. Users can connect their WhatsApp account using either a pairing code or QR code method, plus a complete RESTful API for session management.

## Features
### Web Interface
- **Pair Code Generation**: Generate an 8-digit pairing code by entering phone number
- **QR Code Generation**: Scan QR code with WhatsApp app to link device
- **Session Management**: Automatically sends session file to user with message "ارسل هذا الي البوت"
- **Modern UI**: Dark gradient theme with animated logo and smooth transitions
- **Responsive Design**: Works on mobile and desktop devices

### API Features
- **RESTful API**: Complete API for programmatic session management
- **Session Creation**: Create new sessions via API with pair codes
- **Session Status**: Check if a session is ready and authenticated
- **Session Retrieval**: Download session credentials as JSON or file
- **Session Management**: List, delete, and manage multiple sessions
- **Auto Cleanup**: Automatic cleanup of old sessions after 10 minutes
- **API Documentation**: Beautiful Arabic documentation at `/api-docs`

## Technology Stack
- **Backend**: Node.js with Express
- **WhatsApp Library**: @whiskeysockets/baileys v6.7.18
- **Frontend**: HTML, CSS, JavaScript
- **Port**: 5000 (bound to 0.0.0.0 for Replit compatibility)

## Project Structure
```
.
├── index.js          # Main Express server
├── pair.js           # Pair code generation endpoint
├── qr.js             # QR code generation endpoint
├── pair.html         # Frontend UI
├── mega.js           # Mega.nz integration for file storage
├── logo.jpg          # Custom cat logo
└── package.json      # Node.js dependencies
```

## Key Endpoints
### Web Interface
- `GET /` - Main pairing interface
- `GET /pair?number=<phone>` - Generate pair code for phone number
- `GET /qr` - Generate QR code for linking
- `GET /api-docs` - API Documentation page

### API Endpoints
- `POST /api/create-session` - Create new session and get pair code
- `GET /api/session-status/:sessionId` - Check session status
- `GET /api/get-session/:sessionId` - Get session credentials as JSON
- `GET /api/download-session/:sessionId` - Download creds.json file
- `DELETE /api/delete-session/:sessionId` - Delete a session
- `GET /api/sessions` - List all active sessions

## Environment Setup
- Node.js 20
- All dependencies installed via npm
- Session files are auto-cleaned after use
- Temporary sessions stored in `session*/` and `qr_sessions/` directories

## Customization
- **Brand Name**: elweshaq
- **Theme**: Dark gradient (indigo/slate)
- **Logo**: Custom cat illustration
- **Session Message**: "ارسل هذا الي البوت" (Arabic)

## Recent Changes (October 29, 2025)
### Design Updates
- Updated logo to custom cat design with floating animation
- Changed theme from white to dark gradient (indigo/purple)
- Enhanced buttons with gradient backgrounds and shine effects
- Removed social media icons
- Improved logo with glow effects and animations
- Added gradient text effects for title

### Backend Updates
- Simplified session messages to only send session file with Arabic caption "ارسل هذا الي البوت"
- Changed branding from "Knight Bot" to "elweshaq"
- Server configured for Replit environment (0.0.0.0:5000)

### New Features
- **Complete RESTful API**: Added api.js with full session management
- **API Documentation**: Beautiful Arabic documentation page at /api-docs
- **Programmatic Access**: Create and manage sessions via API calls
- **Session Tracking**: Track multiple active sessions simultaneously
- **Auto Cleanup**: Sessions automatically cleaned after 10 minutes
- **Download Options**: Get sessions as JSON or download as file

## Deployment
- Configured for Replit Autoscale deployment
- Frontend served via webview on port 5000
- No build step required
