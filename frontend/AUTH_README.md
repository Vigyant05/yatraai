# Yatra AI - Travel Planning with Authentication

This project includes a complete authentication system with Supabase integration for user management and travel history tracking.

## Setup Instructions

### 1. Database Setup in Supabase

1. Go to your Supabase dashboard
2. Navigate to the SQL Editor
3. Run the SQL commands from `database_setup.sql` to create the necessary tables and security policies

### 2. Environment Variables

Your `.env` file should contain:
```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Features

#### Authentication
- **Sign Up**: New users can create accounts with name, email, password, and travel interests
- **Sign In**: Existing users can log in with email and password
- **User Profiles**: Stores user information including travel interests
- **Row Level Security**: Data is protected and users can only access their own information

#### Travel History
- **Automatic Saving**: All travel plans are automatically saved to user's history when logged in
- **View History**: Users can view all their past travel plans
- **Delete Plans**: Users can remove travel plans from their history
- **Plan Details**: Full travel plan details are stored and can be viewed

#### User Interface
- **Consistent Styling**: Login page uses the same design system as the main website
- **Dark Mode**: Theme toggle available in both auth and main sections
- **Responsive Design**: Works on all device sizes
- **Error Handling**: Clear error messages for validation and authentication issues

### 4. Database Schema

#### traveller_profiles
- `id`: UUID (Primary Key)
- `user_id`: UUID (Foreign Key to auth.users)
- `name`: TEXT
- `email`: TEXT
- `interests`: TEXT[] (Array of interests)
- `created_at`: TIMESTAMP
- `updated_at`: TIMESTAMP

#### travel_history
- `id`: UUID (Primary Key)
- `user_id`: UUID (Foreign Key to auth.users)
- `destination`: TEXT
- `days`: INTEGER
- `from_date`: DATE
- `to_date`: DATE
- `budget`: DECIMAL
- `interests`: TEXT[] (Array of interests)
- `plan_details`: TEXT (Full AI response)
- `created_at`: TIMESTAMP

### 5. Security Features

- **Row Level Security (RLS)**: Enabled on all tables
- **User Isolation**: Users can only access their own data
- **Secure Authentication**: Handled by Supabase Auth
- **Email Verification**: Configurable in Supabase settings

### 6. Usage Flow

1. **New Users**: 
   - Click "Login / Sign Up" button
   - Choose "Create Account"
   - Fill in details including interests
   - Verify email (if enabled)
   - Start planning trips

2. **Existing Users**:
   - Click "Login / Sign Up" button
   - Sign in with credentials
   - Access travel history via dashboard
   - Continue planning new trips

3. **Travel Planning**:
   - All existing functionality remains the same
   - Plans are automatically saved if user is logged in
   - Users can view and manage their history

### 7. Components Overview

- **AuthContext.jsx**: Manages authentication state
- **AuthPage.jsx**: Login/signup interface
- **UserDashboard.jsx**: User profile and history controls
- **TravelHistory.jsx**: Display and manage travel history
- **supabaseClient.js**: Supabase configuration

### 8. Styling

The authentication components use the same CSS classes and styling system as your existing website:
- Glass card effects
- Modern form inputs
- Interest pill selection
- Theme toggle functionality
- Consistent color scheme and typography

### 9. Development

To run the project:
```bash
npm install
npm run dev
```

Make sure your backend is running on `http://127.0.0.1:8000` for the travel planning API calls.

### 10. Future Enhancements

Potential additions you might consider:
- Social login (Google, Facebook)
- Profile photo upload
- Travel plan sharing
- Export to calendar
- Trip collaboration features
- Push notifications for trip reminders