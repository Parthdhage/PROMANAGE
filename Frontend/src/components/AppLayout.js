import React from 'react'
import Navbar from './Navbar'
import Sidebar from './Sidebar'
import { isDemoMode } from '../api'

const AppLayout = ({ children }) => {
    return (
        <div className='bg-white'>
            <Navbar />
            {isDemoMode && <div className='bg-indigo-50 px-4 py-2 text-sm text-indigo-900 text-center' role='status'>Portfolio demo — projects are saved only in this browser. No account, server, or shared database.</div>}
            <div className=' w-screen flex container mx-auto' style={{ height: isDemoMode ? 'calc(100vh - 92px)' : 'calc(100vh - 56px)' }}>
                <div className="w-[220px]">
                    <Sidebar />
                </div>
                <div className="flex-1">
                    <div className="flex">
                        {children}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default AppLayout