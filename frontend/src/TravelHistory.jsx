import React, { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import { useAuth } from './AuthContext'

const TravelHistory = ({ user }) => {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [isDarkMode, setIsDarkMode] = useState(false)

  useEffect(() => {
    if (user) {
      fetchTravelHistory()
    }
  }, [user])

  const fetchTravelHistory = async () => {
    try {
      const { data, error } = await supabase
        .from('travel_history')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      setHistory(data || [])
    } catch (error) {
      console.error('Error fetching travel history:', error)
    } finally {
      setLoading(false)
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
      
      // Add to local state
      setHistory(prev => [data[0], ...prev])
      return { success: true }
    } catch (error) {
      console.error('Error saving travel plan:', error)
      return { success: false, error: error.message }
    }
  }

  const deleteTravelPlan = async (planId) => {
    try {
      const { error } = await supabase
        .from('travel_history')
        .delete()
        .eq('id', planId)
        .eq('user_id', user.id)

      if (error) throw error
      
      // Remove from local state
      setHistory(prev => prev.filter(plan => plan.id !== planId))
      return { success: true }
    } catch (error) {
      console.error('Error deleting travel plan:', error)
      return { success: false, error: error.message }
    }
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const getCurrencyFromPlanDetails = (planDetails) => {
    try {
      if (!planDetails) return '$';
      const details = typeof planDetails === 'string' 
        ? (planDetails.startsWith('{') ? JSON.parse(planDetails) : planDetails)
        : planDetails;
      
      if (details && typeof details === 'object' && details.itinerary?.currency) {
        return details.itinerary.currency;
      }
    } catch (error) {
      console.warn('Error parsing plan details for currency:', error);
    }
    return '$';
  };

  const renderPlanDetails = (planDetails) => {
    if (!planDetails) return 'No details available';
    
    try {
      // Parse the plan details if it's a JSON string
      const details = typeof planDetails === 'string' 
        ? (planDetails.startsWith('{') ? JSON.parse(planDetails) : planDetails)
        : planDetails;
      
      // If it's the new backend format with structured data
      if (details && typeof details === 'object' && details.itinerary) {
        const itinerary = details.itinerary;
        return (
          <div className="structured-plan-details">
            {/* Hotels */}
            {itinerary.hotels && itinerary.hotels.length > 0 && (
              <div className="plan-section">
                <h4>🏨 Hotels</h4>
                {itinerary.hotels.map((hotel, idx) => (
                  <div key={idx} className="plan-item">
                    <strong>{hotel.name}</strong>
                    <br />
                    {hotel.description}
                    {hotel.link && (
                      <div className="hotel-link">
                        <a href={hotel.link} target="_blank" rel="noopener noreferrer" className="google-link">
                          🔗 View on Google
                        </a>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            
            {/* Daily Plans */}
            {itinerary.cities && itinerary.cities.length > 0 && (
              <div className="plan-section">
                <h4>📅 Daily Itinerary</h4>
                {itinerary.cities.map((day, idx) => (
                  <div key={idx} className="plan-day">
                    <strong>Day {idx + 1}: {day.date}</strong>
                    
                    {/* Activities */}
                    {day.activities && day.activities.length > 0 && (
                      <div className="day-activities">
                        <strong>🎯 Activities:</strong>
                        {day.activities.map((activity, i) => (
                          <div key={i} className="activity-item">
                            <strong>{activity.time}:</strong> {activity.description}
                            {activity.location && <div className="activity-location">📍 {activity.location}</div>}
                            {activity.link && (
                              <div className="activity-link">
                                <a href={activity.link} target="_blank" rel="noopener noreferrer" className="google-link">
                                  🔗 View on Google
                                </a>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Restaurants (new format) */}
                    {day.restaurants && day.restaurants.length > 0 && (
                      <div className="day-restaurants">
                        <strong>🍽️ Restaurants:</strong>
                        {day.restaurants.map((restaurant, i) => (
                          <div key={i} className="restaurant-item">
                            <strong>{restaurant.meal}:</strong> {restaurant.name}
                            {restaurant.description && <div className="restaurant-desc">• {restaurant.description}</div>}
                            {restaurant.link && (
                              <div className="restaurant-link">
                                <a href={restaurant.link} target="_blank" rel="noopener noreferrer" className="google-link">
                                  🔗 View on Google
                                </a>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Meals (fallback for old format) */}
                    {day.meals && day.meals.length > 0 && !day.restaurants && (
                      <div className="day-meals">
                        <strong>🍽️ Meals:</strong>
                        {day.meals.map((meal, i) => (
                          <div key={i}>• {meal}</div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            
            {/* AI Message */}
            {details.ai_message && (
              <div className="plan-section">
                <h4> AI Recommendations</h4>
                <div className="ai-message">
                  {details.ai_message.split('\n').map((line, idx) => (
                    <div key={idx}>{line}</div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      }
      
      // Fallback for old format - just show as formatted text
      return (
        <div className="simple-plan-details">
          {typeof details === 'string' 
            ? details.split('\n').map((line, idx) => <div key={idx}>{line}</div>)
            : JSON.stringify(details, null, 2)
          }
        </div>
      );
    } catch (error) {
      // If parsing fails, show as plain text
      return (
        <div className="simple-plan-details">
          {typeof planDetails === 'string' 
            ? planDetails.split('\n').map((line, idx) => <div key={idx}>{line}</div>)
            : 'Unable to display plan details'
          }
        </div>
      );
    }
  }

  if (loading) {
    return (
      <div className="form-glass-card wide-card">
        <div className="form-card-header horizontal">
          <div className="form-header-icon">📚</div>
          <div className="form-header-title">Loading Travel History...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="form-glass-card wide-card">
      <div className="form-card-header travel-history-header">
        <div className="form-header-title">Your Travel History</div>
        <div className="form-header-mini">
          {history.length} trip{history.length !== 1 ? 's' : ''} planned
        </div>
      </div>

      {history.length === 0 ? (
        <div className="form-block">
          <p style={{ textAlign: 'center', color: '#666', fontStyle: 'italic' }}>
            No travel plans yet. Create your first trip to see it here!
          </p>
        </div>
      ) : (
        <div className="travel-history-grid">
          {history.map((trip) => (
            <div key={trip.id} className="travel-history-card">
              <div className="travel-card-header">
                <h3>{trip.destination}</h3>
                <button
                  onClick={() => deleteTravelPlan(trip.id)}
                  className="delete-btn"
                  title="Delete this trip"
                >
                  🗑️
                </button>
              </div>
              
              <div className="travel-card-details">
                <div className="detail-row">
                  <span className="detail-label">📅 Duration:</span>
                  <span>{trip.days} days</span>
                </div>
                
                <div className="detail-row">
                  <span className="detail-label">🗓️ Dates:</span>
                  <span>{formatDate(trip.from_date)} - {formatDate(trip.to_date)}</span>
                </div>
                
                <div className="detail-row">
                  <span className="detail-label">💰 Budget:</span>
                  <span>{getCurrencyFromPlanDetails(trip.plan_details)}{trip.budget}</span>
                </div>
                
                {trip.interests && trip.interests.length > 0 && (
                  <div className="detail-row">
                    <span className="detail-label">🎯 Interests:</span>
                    <div className="interest-tags">
                      {trip.interests.map((interest, index) => (
                        <span key={index} className="interest-tag">
                          {interest}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                
                <div className="detail-row">
                  <span className="detail-label">📝 Created:</span>
                  <span>{formatDate(trip.created_at)}</span>
                </div>
              </div>

              {trip.plan_details && (
                <div className="travel-card-plan">
                  <details>
                    <summary>View Trip Details</summary>
                    <div className="plan-content">
                      {renderPlanDetails(trip.plan_details)}
                    </div>
                  </details>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// Export the component and the saveTravelPlan function for use in other components
export default TravelHistory
export { TravelHistory }