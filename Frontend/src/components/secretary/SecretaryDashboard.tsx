import { Upload, FileText, Users, Calendar, Download, Search, UserPlus, File } from "lucide-react";
import { MetricCard } from "../dashboard/MetricCard";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Badge } from "../ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { useEffect, useState } from "react";
import { membersAPI, Member } from "../../services/api";

const recentDocuments = [
  { name: 'Meeting Minutes - Nov 5', type: 'PDF', size: '245 KB', uploaded: '2025-11-05 14:30', status: 'Published' },
  { name: 'User Registration Form', type: 'DOCX', size: '128 KB', uploaded: '2025-11-05 10:15', status: 'Draft' },
  { name: 'Event Report Q4 2025', type: 'PDF', size: '1.2 MB', uploaded: '2025-11-04 16:45', status: 'Published' },
  { name: 'Financial Summary Oct', type: 'XLSX', size: '456 KB', uploaded: '2025-11-03 09:20', status: 'Published' },
  { name: 'Attendance Sheet Nov', type: 'XLSX', size: '89 KB', uploaded: '2025-11-02 11:00', status: 'Draft' },
];

const recentUsersStatic = [
  { id: 'M248', name: 'Alex Rivera', email: 'alex.r@its.edu', joined: '2025-11-05', status: 'Pending Verification', role: 'Member' },
  { id: 'M247', name: 'Emma Thompson', email: 'emma.t@its.edu', joined: '2025-11-05', status: 'Active', role: 'Member' },
  { id: 'M246', name: 'James Wilson', email: 'james.w@its.edu', joined: '2025-11-04', status: 'Active', role: 'Member' },
  { id: 'M245', name: 'Sophia Chen', email: 'sophia.c@its.edu', joined: '2025-11-03', status: 'Pending Verification', role: 'Member' },
];

// We'll fetch recent users from the API when available. Fallback to static data above.

const upcomingEvents = [
  { name: 'General Assembly', date: '2025-11-10', time: '14:00', venue: 'Main Hall', attendees: 156 },
  { name: 'Tech Workshop', date: '2025-11-15', time: '10:00', venue: 'Lab 301', attendees: 42 },
  { name: 'Photobooth Session', date: '2025-11-18', time: '13:00', venue: 'Student Center', attendees: 28 },
];

const documentCategories = [
  { name: 'Meeting Minutes', count: 24, recent: 3 },
  { name: 'Reports', count: 18, recent: 2 },
  { name: 'Forms', count: 12, recent: 1 },
  { name: 'Certificates', count: 45, recent: 0 },
  { name: 'Memos', count: 31, recent: 4 },
];

export function SecretaryDashboard() {
  const [recentUsers, setRecentUsers] = useState<Array<{
    id: string | number;
    name: string;
    email?: string;
    joined?: string;
    status?: string;
    role?: string;
  }> | null>(null);

  useEffect(() => {
    let mounted = true;
    const loadRecentUsers = async () => {
      try {
        const resp = await membersAPI.getMembers(1, 5);
        if (mounted && resp && (resp as any).success) {
          const data = (resp as any).data.data || [];
          const mapped = data.map((u: Member) => ({
            id: u.id,
            name: u.name || u.email || 'Unknown',
            email: u.email,
            joined: u.created_at ? u.created_at.split('T')[0] : undefined,
            status: u.is_active ? 'Active' : 'Pending Verification',
            role: u.role || 'member',
          }));
          setRecentUsers(mapped);
          return;
        }
      } catch (err) {
        console.error('Failed to fetch recent users:', err);
      }

      // fallback
      if (mounted) setRecentUsers(recentUsersStatic);
    };

    loadRecentUsers();
    return () => { mounted = false; };
  }, []);
  return (
    <div className="p-4 md:p-8 space-y-4 md:space-y-6 bg-[#F5F5F5] min-h-full">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 md:gap-0">
        <div>
          <h3 className="text-gray-900">Secretary Dashboard</h3>
          <p className="text-sm text-gray-600 mt-1">Document management and user administration</p>
        </div>
        <div className="flex flex-wrap gap-2 md:gap-3 w-full md:w-auto">
          <Button className="flex-1 md:flex-initial rounded-xl gap-2 bg-[#2E7D32] hover:bg-[#1B5E20]">
            <Upload className="w-4 h-4" />
            <span className="hidden sm:inline">Upload Document</span>
            <span className="sm:hidden">Upload</span>
          </Button>
          <Button className="flex-1 md:flex-initial rounded-xl gap-2 bg-[#FFB300] hover:bg-[#FF8F00] text-gray-900">
            <UserPlus className="w-4 h-4" />
            <span className="hidden sm:inline">Add User</span>
            <span className="sm:hidden">Add</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <MetricCard
          title="Total Documents"
          value="130"
          change="+5 this week"
          icon={FileText}
          iconColor="#2E7D32"
          trend="up"
        />
        <MetricCard
          title="Pending Reviews"
          value="7"
          change="3 high priority"
          icon={File}
          iconColor="#FF7043"
          trend="neutral"
        />
        <MetricCard
          title="New Users"
          value="12"
          change="This month"
          icon={Users}
          iconColor="#FFB300"
          trend="up"
        />
        <MetricCard
          title="Upcoming Events"
          value="3"
          change="Next 2 weeks"
          icon={Calendar}
          iconColor="#9E9E9E"
          trend="neutral"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        <div className="lg:col-span-2 space-y-4 md:space-y-6">
          <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-4 md:mb-6 gap-3">
              <h4 className="text-gray-900">Recent Documents</h4>
              <div className="flex gap-3 w-full md:w-auto">
                <div className="relative flex-1 md:flex-initial">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input 
                    placeholder="Search documents..." 
                    className="w-full md:w-64 rounded-xl pl-10"
                  />
                </div>
              </div>
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Document Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead>Uploaded</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentDocuments.map((doc, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-[#2E7D32]/10 flex items-center justify-center">
                            <FileText className="w-4 h-4 text-[#2E7D32]" />
                          </div>
                          <span className="text-sm">{doc.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">{doc.type}</TableCell>
                      <TableCell className="text-sm text-gray-600">{doc.size}</TableCell>
                      <TableCell className="text-xs text-gray-500">{doc.uploaded}</TableCell>
                      <TableCell>
                        <span className={`px-3 py-1 rounded-full text-xs ${
                          doc.status === 'Published' 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-yellow-100 text-yellow-700'
                        }`}>
                          {doc.status}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" className="rounded-lg">
                          <Download className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden space-y-3">
              {recentDocuments.map((doc, index) => (
                <div key={index} className="p-4 bg-white border border-gray-200 rounded-xl">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-10 h-10 rounded-lg bg-[#2E7D32]/10 flex items-center justify-center flex-shrink-0">
                      <FileText className="w-5 h-5 text-[#2E7D32]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-900">{doc.name}</p>
                      <p className="text-xs text-gray-500 mt-1">{doc.uploaded}</p>
                    </div>
                  </div>
                  <div className="space-y-2 pt-3 border-t border-gray-100">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-600">Type</span>
                      <span className="text-sm text-gray-900">{doc.type}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-600">Size</span>
                      <span className="text-sm text-gray-900">{doc.size}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-600">Status</span>
                      <span className={`px-3 py-1 rounded-full text-xs ${
                        doc.status === 'Published' 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {doc.status}
                      </span>
                    </div>
                    <Button variant="outline" size="sm" className="w-full rounded-lg mt-2">
                      <Download className="w-4 h-4 mr-2" />
                      Download
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-4 md:mb-6 gap-3">
              <h4 className="text-gray-900">New User Registrations</h4>
              <Button variant="outline" className="rounded-xl text-sm w-full md:w-auto">
                View All
              </Button>
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(recentUsers || recentUsersStatic).map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="text-sm">{user.id}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="w-8 h-8">
                            <AvatarFallback className="bg-[#2E7D32] text-white text-xs">
                              {user.name.split(' ').map(n => n[0]).join('')}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm">{user.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">{user.email}</TableCell>
                      <TableCell className="text-sm">{user.joined}</TableCell>
                      <TableCell>
                        <span className={`px-3 py-1 rounded-full text-xs ${
                          user.status === 'Active' 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-yellow-100 text-yellow-700'
                        }`}>
                          {user.status}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Button size="sm" variant="outline" className="rounded-lg text-xs">
                          Review
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden space-y-3">
              {(recentUsers || recentUsersStatic).map((user) => (
                <div key={user.id} className="p-4 bg-white border border-gray-200 rounded-xl">
                  <div className="flex items-start gap-3 mb-3">
                    <Avatar className="w-12 h-12 flex-shrink-0">
                      <AvatarFallback className="bg-[#2E7D32] text-white">
                        {user.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-900 truncate">{user.name}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{user.id}</p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs flex-shrink-0 ${
                          user.status === 'Active' 
                            ? 'bg-green-100 text-green-700' 
                            : 'bg-yellow-100 text-yellow-700'
                        }`}>
                          {user.status}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 mt-1 truncate">{user.email}</p>
                    </div>
                  </div>
                  <div className="space-y-2 pt-3 border-t border-gray-100">
                    <div className="flex justify-between">
                      <span className="text-xs text-gray-600">Joined Date</span>
                      <span className="text-sm text-gray-900">{user.joined}</span>
                    </div>
                    <Button variant="outline" size="sm" className="w-full rounded-lg mt-2">
                      Review Application
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-4 md:space-y-6">
          <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
            <h5 className="text-gray-900 mb-4">Upload Center</h5>
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-[#2E7D32] transition-colors cursor-pointer mb-4">
              <Upload className="w-10 h-10 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-700 mb-1">Drop files here</p>
              <p className="text-xs text-gray-500">or click to browse</p>
            </div>
            <Button className="w-full rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20]">
              Select Files
            </Button>
          </Card>

          <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
            <h5 className="text-gray-900 mb-4">Document Categories</h5>
            <div className="space-y-3">
              {documentCategories.map((category, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#2E7D32]/10 flex items-center justify-center">
                      <FileText className="w-4 h-4 text-[#2E7D32]" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-900">{category.name}</p>
                      <p className="text-xs text-gray-500">{category.count} documents</p>
                    </div>
                  </div>
                  {category.recent > 0 && (
                    <Badge className="bg-[#FF7043] text-white text-xs">
                      +{category.recent}
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
            <h5 className="text-gray-900 mb-4">Upcoming Events</h5>
            <div className="space-y-3">
              {upcomingEvents.map((event, index) => (
                <div key={index} className="p-3 bg-gradient-to-r from-[#2E7D32]/5 to-transparent rounded-xl border-l-4 border-[#2E7D32]">
                  <p className="text-sm text-gray-900">{event.name}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Calendar className="w-3 h-3 text-gray-500" />
                    <p className="text-xs text-gray-600">{event.date} at {event.time}</p>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{event.venue} • {event.attendees} attendees</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}