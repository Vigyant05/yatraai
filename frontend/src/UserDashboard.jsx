import React, { useState, useEffect } from 'react'
import { useAuth } from './AuthContext'
import { supabase } from './supabaseClient'
import TravelHistory from './TravelHistory'

const UserDashboard = ({ onLogout, userProfile, onSaveTravelPlan }) => {
  const { user, signOut } = useAuth()
  const [profile, setProfile] = useState(userProfile)
  const [showHistory, setShowHistory] = useState(false)

  const handleSignOut = async () => {
    try {
      await signOut()
      onLogout?.()
    } catch (error) {
      console.error('Error signing out:', error)
    }
  }

  const saveTravelPlan = async (planData) => {
    try {
      const { data, error } = await supabase
        .from('travel_history')
        .insert([
          {
            user_id: user.id,
            destination: planData.destination,
            days: planData.days,
            from_date: planData.from,
            to_date: planData.to,
            budget: planData.budget,
            interests: planData.interests,
            plan_details: planData.planDetails,
            created_at: new Date().toISOString()
          }
        ])
        .select()

      if (error) throw error
      
      return { success: true, data: data[0] }
    } catch (error) {
      console.error('Error saving travel plan:', error)
      return { success: false, error: error.message }
    }
  }

  // Expose saveTravelPlan function to parent
  useEffect(() => {
    if (onSaveTravelPlan) {
      onSaveTravelPlan(saveTravelPlan)
    }
  }, [onSaveTravelPlan])

  return (
    <div className="user-dashboard">
      {/* User Header */}
      <div className="form-glass-card wide-card user-dashboard-header" style={{ marginBottom: '1rem' }}>
        <div className="user-dashboard-content">
          <div className="user-welcome-section">
            <div className="form-header-icon"></div>
            <div className="form-header-title">
              Welcome, {profile?.name || user?.user_metadata?.name || 'Traveller'}!
            </div>
            <div className="form-header-mini">
              {user?.email}
            </div>
          </div>
          <div className="user-dashboard-buttons">
            {/* History Toggle */}
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="modern-cta-btn"
              style={{ 
                padding: '0.5rem 1rem',
                fontSize: '0.9rem',
                background: showHistory ? '#186353' : '#17a976'
              }}
            >
              {showHistory ? 'Hide History' : 'Show History'}
            </button>
            
            {/* Sign Out */}
            <button
              onClick={handleSignOut}
              className="modern-cta-btn"
              style={{ 
                padding: '0.5rem 1rem',
                fontSize: '0.9rem',
                background: '#ef4444'
              }}
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* User Profile Info */}
        {profile?.interests && profile.interests.length > 0 && (
          <div className="form-block">
            <label>
              <span className="input-ico">🎯</span>
              Your Interests
            </label>
            <div className="interest-pills">
              {profile.interests.map((interest, index) => (
                <div key={index} className="interest-pill selected">
                  {interest}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Travel History */}
      {showHistory && (
        <TravelHistory user={user} />
      )}
    </div>
  )
}

export default UserDashboard