import React, { useState, useEffect } from 'react';
import axios from 'axios';

const TechnicianAssignments = () => {
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedTechnician, setExpandedTechnician] = useState(null);

  useEffect(() => {
    fetchTechnicianAssignments();
  }, []);

  const fetchTechnicianAssignments = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/admin/technicians/assignments', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTechnicians(response.data);
      setError('');
    } catch (error) {
      console.error('Error fetching technician assignments:', error);
      setError(error.response?.data?.error || 'Error loading technician assignments');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="w-16 h-16 border-2 border-[#00ff9d] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="bg-[#111111] p-8 rounded-lg border border-[#1a1a1a] max-w-md w-full">
          <h2 className="text-2xl font-bold text-[#ff3333] mb-4 text-center">Error</h2>
          <p className="text-[#ffffff] text-center mb-4">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-[#00ff9d] mb-8 text-center">Technician Assignments</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {technicians.map((tech) => (
            <div 
              key={tech.technician_id}
              className="bg-[#111111] rounded-lg p-6 border border-[#1a1a1a] shadow-lg hover:border-[#00ff9d] transition-colors duration-300"
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-xl font-bold text-[#ffffff]">{tech.technician_name}</h2>
                  <p className="text-[#666666]">{tech.technician_email}</p>
                  <p className="text-[#666666]">{tech.technician_phone}</p>
                </div>
                <button
                  onClick={() => setExpandedTechnician(expandedTechnician === tech.technician_id ? null : tech.technician_id)}
                  className="text-[#00ff9d] hover:text-[#00cc7d] transition-colors"
                >
                  {expandedTechnician === tech.technician_id ? 'Hide Details' : 'Show Details'}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="bg-[#0a0a0a] p-3 rounded text-center">
                  <p className="text-sm text-[#666666]">Total</p>
                  <p className="text-xl text-[#ffffff] font-bold">{tech.total_requests}</p>
                </div>
                <div className="bg-[#0a0a0a] p-3 rounded text-center">
                  <p className="text-sm text-[#666666]">In Progress</p>
                  <p className="text-xl text-[#ffffff] font-bold">{tech.in_progress_requests}</p>
                </div>
                <div className="bg-[#0a0a0a] p-3 rounded text-center">
                  <p className="text-sm text-[#666666]">Completed</p>
                  <p className="text-xl text-[#ffffff] font-bold">{tech.completed_requests}</p>
                </div>
              </div>

              {expandedTechnician === tech.technician_id && (
                <div className="mt-4">
                  <h3 className="text-lg font-semibold text-[#ffffff] mb-3">Assigned Requests</h3>
                  <div className="space-y-3">
                    {tech.requests.map((request) => (
                      <div key={request.id_request} className="bg-[#0a0a0a] p-4 rounded border border-[#1a1a1a]">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="text-[#ffffff] font-medium">{request.client_name}</p>
                            <p className="text-sm text-[#666666]">{request.client_email}</p>
                          </div>
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            request.status === 'completed' ? 'bg-[#00ff9d] bg-opacity-20 text-[#00ff9d]' :
                            request.status === 'in_progress' ? 'bg-yellow-500 bg-opacity-20 text-yellow-500' :
                            'bg-red-500 bg-opacity-20 text-red-500'
                          }`}>
                            {request.status}
                          </span>
                        </div>
                        <p className="text-[#ffffff] text-sm mb-2">{request.description}</p>
                        <div className="flex justify-between items-center text-sm">
                          <span className="text-[#666666]">
                            {new Date(request.created_at).toLocaleDateString()}
                          </span>
                          {request.price && (
                            <span className="text-[#00ff9d] font-medium">
                              ${request.price}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TechnicianAssignments; 