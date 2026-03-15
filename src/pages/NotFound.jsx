import React from "react";
import { Link } from "react-router-dom";
import { LineChart, Home, Activity } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col items-center justify-center p-4 font-sans text-zinc-900 relative overflow-hidden">
      
      {/* Background Animated Radar/Pulse Effect */}
      <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none">
        <div className="w-[600px] h-[600px] border border-zinc-900 rounded-full animate-[ping_4s_cubic-bezier(0,0,0.2,1)_infinite]" />
        <div className="w-[800px] h-[800px] border border-zinc-900 rounded-full absolute animate-[ping_4s_cubic-bezier(0,0,0.2,1)_infinite_1s]" />
      </div>

      <div className="relative z-10 text-center max-w-lg mx-auto flex flex-col items-center">
        
        {/* Animated App Logo */}
        <div className="flex justify-center mb-8">
          <div className="w-16 h-16 bg-zinc-900 flex items-center justify-center rounded-2xl shadow-xl relative group transition-transform duration-500 hover:scale-110">
            <LineChart className="w-8 h-8 text-white" />
            {/* Red Alert Dot */}
            <div className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-rose-500 rounded-full animate-ping opacity-75" />
            <div className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-rose-500 rounded-full border-2 border-white" />
          </div>
        </div>

        {/* 404 Typography with Trading Theme */}
        <div className="flex items-center justify-center gap-2 sm:gap-4 mb-2 select-none">
          <span className="text-[100px] sm:text-[140px] font-black tracking-tighter text-zinc-900 leading-none">4</span>
          
          {/* Animated "0" Replacement */}
          <div className="w-20 h-20 sm:w-28 sm:h-28 bg-rose-50 rounded-full flex items-center justify-center border-8 border-rose-100 relative overflow-hidden shadow-inner">
            <Activity className="w-10 h-10 sm:w-14 sm:h-14 text-rose-500 animate-pulse" strokeWidth={2.5} />
            <div className="absolute inset-0 bg-rose-500/10 animate-[pulse_2s_ease-in-out_infinite]" />
          </div>
          
          <span className="text-[100px] sm:text-[140px] font-black tracking-tighter text-zinc-900 leading-none">4</span>
        </div>

        {/* Messaging */}
        <div className="mt-4 mb-10 space-y-3">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">Signal Lost</h2>
          <p className="text-zinc-500 text-sm sm:text-base font-medium px-4 leading-relaxed">
            The market coordinates you are looking for do not exist. <br className="hidden sm:block" /> 
            The route might have been liquidated or moved to a new ticker.
          </p>
        </div>

        {/* Call to Action */}
        <Link 
          to="/dashboard" 
          className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5 bg-zinc-900 hover:bg-zinc-800 text-white font-semibold rounded-xl transition-all duration-300 hover:shadow-[0_8px_30px_rgb(0,0,0,0.12)] active:scale-95 group"
        >
          <Home className="w-4 h-4 group-hover:-translate-y-0.5 transition-transform" />
          Return to Terminal
        </Link>
      </div>

      {/* Footer Branding */}
      <div className="absolute bottom-8 left-0 right-0 text-center">
        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] select-none">
          ETFlytics Quant Engine
        </p>
      </div>
    </div>
  );
}