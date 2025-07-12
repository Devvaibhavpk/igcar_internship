"use client"
import React from 'react';
import { BarChart3, Mail, Phone, MapPin, ExternalLink, Users } from 'lucide-react';

const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  const teamMembers = [
    'Mithil Girish',
    'Adhithyan C',
    'Goutham',
    'Vaibhav PK',
    'Hari Krishna',
    'Rahul S'
  ];

  return (
    <footer className="bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Project Info */}
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2 bg-blue-600 rounded-lg">
                <BarChart3 className="h-6 w-6 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold">IGCAR Project</h3>
                <p className="text-gray-300">Radiation Data Analysis System</p>
              </div>
            </div>
            <p className="text-gray-300 mb-4 max-w-md">
              Radiation analysis platform for comprehensive 
              environmental data visualization and machine learning-based predictions.
            </p>
            <div className="flex space-x-4">
              <a 
                href="https://www.igcar.gov.in" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center space-x-1 text-blue-400 hover:text-blue-300 transition-colors"
              >
                <span>Visit IGCAR</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Team Section */}
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center space-x-2 mb-4">
              <Users className="h-5 w-5 text-blue-400" />
              <h4 className="text-lg font-semibold">Development Team</h4>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {teamMembers.map((member, index) => (
                <div key={index} className="text-gray-300 text-sm">
                  {member}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-gray-800 mt-8 pt-8">
          <div className="flex flex-col md:flex-row justify-center items-center">
            <div className="text-gray-400 text-sm mb-4 md:mb-0">
              © {currentYear} IGCAR. All rights reserved.
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;