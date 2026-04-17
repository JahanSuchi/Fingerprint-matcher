## Fingerprint Authentication System

A real-world biometric identity verification platform combining hardware integration, cross-language services, and machine learning–based fingerprint matching for secure authentication workflows.

## Key Features
- Real-time fingerprint capture using Futronic fingerprint scanner
- Device integration via .NET capture service
- Biometric matching using SourceAFIS (Java)
- REST-based communication between frontend, backend, and device layer
- React-based interactive UI for fingerprint capture and verification
- Matching score generation for identity comparison

## System Architecture

The system follows a 3-layer distributed architecture:

1. Frontend (React)
- Initiates fingerprint capture request
- Displays capture status and matching results
- Communicates with .NET service and Spring Boot API
2. Device Layer (.NET Service)
- Interfaces with Futronic fingerprint scanner
- Captures fingerprint image from hardware
- Sends captured image to backend API
3. Backend (Spring Boot + SourceAFIS)
- Receives fingerprint images
- Extracts fingerprint features
- Performs biometric matching using SourceAFIS
- Returns similarity score to frontend
  
## System Workflow
- User triggers fingerprint scan from React UI
- React sends request to .NET service
- .NET service activates Futronic device and captures fingerprint
- Captured image is sent to Spring Boot backend
- Backend processes fingerprint using SourceAFIS
- Matching score is computed and returned
- Frontend displays authentication result

## Tech Stack
- Frontend: React.js
- Backend: Spring Boot (Java)
- Biometric Engine: SourceAFIS
- Device Integration: .NET (C#)
- Hardware: Futronic Fingerprint Scanner
- Communication: REST APIs
