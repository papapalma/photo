import { Bell, Camera, FileText, DollarSign, Users, CheckCircle, Settings, Filter } from "lucide-react";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { Switch } from "../ui/switch";
import { Label } from "../ui/label";

const notifications = [
  {
    id: 1,
    type: 'photo',
    icon: Camera,
    iconColor: '#2E7D32',
    title: 'Your photos are ready!',
    message: 'Photobooth session photos from "Orientation 2025" are now available for download.',
    time: '5 minutes ago',
    read: false,
    actionLabel: 'View Photos',
  },
  {
    id: 2,
    type: 'document',
    icon: FileText,
    iconColor: '#FFB300',
    title: 'New document uploaded',
    message: 'Secretary uploaded "Meeting Minutes - Nov 5, 2025". Check it out in your files.',
    time: '1 hour ago',
    read: false,
    actionLabel: 'View Document',
  },
  {
    id: 3,
    type: 'payment',
    icon: DollarSign,
    iconColor: '#FF7043',
    title: 'Payment confirmed',
    message: 'Your photobooth session payment of ₱500 has been successfully processed.',
    time: '3 hours ago',
    read: true,
    actionLabel: 'View Receipt',
  },
  {
    id: 4,
    type: 'event',
    icon: Users,
    iconColor: '#2E7D32',
    title: 'Upcoming event reminder',
    message: 'General Assembly is scheduled for November 10, 2025 at 2:00 PM in Main Hall.',
    time: '5 hours ago',
    read: true,
    actionLabel: 'View Event',
  },
  {
    id: 5,
    type: 'photo',
    icon: Camera,
    iconColor: '#2E7D32',
    title: 'Photo session booked',
    message: 'Your photobooth session is confirmed for November 18, 2025 at 1:00 PM.',
    time: '1 day ago',
    read: true,
    actionLabel: 'View Booking',
  },
  {
    id: 6,
    type: 'system',
    icon: CheckCircle,
    iconColor: '#4CAF50',
    title: 'Profile updated successfully',
    message: 'Your profile information has been updated and saved.',
    time: '2 days ago',
    read: true,
    actionLabel: null,
  },
  {
    id: 7,
    type: 'document',
    icon: FileText,
    iconColor: '#FFB300',
    title: 'Certificate available',
    message: 'Your Workshop Certificate 2025 is now ready for download.',
    time: '3 days ago',
    read: true,
    actionLabel: 'Download',
  },
];

export function NotificationsPage() {
  const unreadCount = notifications.filter(n => !n.read).length;
  const photoNotifications = notifications.filter(n => n.type === 'photo');
  const documentNotifications = notifications.filter(n => n.type === 'document');
  const systemNotifications = notifications.filter(n => ['payment', 'event', 'system'].includes(n.type));

  const renderNotifications = (notifs: typeof notifications) => (
    <div className="space-y-3">
      {notifs.map((notif) => {
        const Icon = notif.icon;
        return (
          <Card 
            key={notif.id} 
            className={`p-4 rounded-xl border transition-all ${
              notif.read 
                ? 'border-gray-200 bg-white' 
                : 'border-[#2E7D32] bg-[#2E7D32]/5'
            }`}
          >
            <div className="flex gap-4">
              <div 
                className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ backgroundColor: `${notif.iconColor}15` }}
              >
                <Icon className="w-6 h-6" style={{ color: notif.iconColor }} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-4 mb-1">
                  <h5 className="text-gray-900">{notif.title}</h5>
                  {!notif.read && (
                    <div className="w-2 h-2 rounded-full bg-[#FF7043] flex-shrink-0 mt-1"></div>
                  )}
                </div>
                <p className="text-sm text-gray-600 mb-2">{notif.message}</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500">{notif.time}</span>
                  {notif.actionLabel && (
                    <Button size="sm" variant="outline" className="rounded-lg text-xs">
                      {notif.actionLabel}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );

  return (
    <div className="p-8 space-y-6 bg-[#F5F5F5] min-h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-gray-900">Notifications</h3>
          <p className="text-sm text-gray-600 mt-1">
            You have {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="rounded-xl gap-2">
            <Filter className="w-4 h-4" />
            Filter
          </Button>
          <Button variant="outline" className="rounded-xl gap-2">
            <CheckCircle className="w-4 h-4" />
            Mark All Read
          </Button>
          <Button className="rounded-xl gap-2 bg-[#2E7D32] hover:bg-[#1B5E20]">
            <Settings className="w-4 h-4" />
            Settings
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">All Notifications</p>
              <h3 className="text-gray-900">{notifications.length}</h3>
              <p className="text-xs text-gray-600 mt-2">{unreadCount} unread</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#2E7D32]/10 flex items-center justify-center">
              <Bell className="w-6 h-6 text-[#2E7D32]" />
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Photo Updates</p>
              <h3 className="text-gray-900">{photoNotifications.length}</h3>
              <p className="text-xs text-gray-600 mt-2">Photobooth alerts</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#FFB300]/10 flex items-center justify-center">
              <Camera className="w-6 h-6 text-[#FFB300]" />
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Documents</p>
              <h3 className="text-gray-900">{documentNotifications.length}</h3>
              <p className="text-xs text-gray-600 mt-2">File updates</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#FF7043]/10 flex items-center justify-center">
              <FileText className="w-6 h-6 text-[#FF7043]" />
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">System</p>
              <h3 className="text-gray-900">{systemNotifications.length}</h3>
              <p className="text-xs text-gray-600 mt-2">Events & payments</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#9E9E9E]/10 flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-[#9E9E9E]" />
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2">
          <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
            <Tabs defaultValue="all">
              <div className="flex items-center justify-between mb-6">
                <TabsList>
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="unread">Unread ({unreadCount})</TabsTrigger>
                  <TabsTrigger value="photos">Photos</TabsTrigger>
                  <TabsTrigger value="documents">Documents</TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="all" className="mt-0">
                {renderNotifications(notifications)}
              </TabsContent>

              <TabsContent value="unread" className="mt-0">
                {unreadCount > 0 ? (
                  renderNotifications(notifications.filter(n => !n.read))
                ) : (
                  <div className="text-center py-12">
                    <CheckCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-600">No unread notifications</p>
                    <p className="text-sm text-gray-500 mt-1">You're all caught up!</p>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="photos" className="mt-0">
                {renderNotifications(photoNotifications)}
              </TabsContent>

              <TabsContent value="documents" className="mt-0">
                {renderNotifications(documentNotifications)}
              </TabsContent>
            </Tabs>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
            <h5 className="text-gray-900 mb-4">Notification Settings</h5>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <Label htmlFor="photo-notif" className="text-sm text-gray-700 cursor-pointer">
                  Photo Updates
                </Label>
                <Switch id="photo-notif" defaultChecked />
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <Label htmlFor="doc-notif" className="text-sm text-gray-700 cursor-pointer">
                  Document Alerts
                </Label>
                <Switch id="doc-notif" defaultChecked />
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <Label htmlFor="event-notif" className="text-sm text-gray-700 cursor-pointer">
                  Event Reminders
                </Label>
                <Switch id="event-notif" defaultChecked />
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <Label htmlFor="payment-notif" className="text-sm text-gray-700 cursor-pointer">
                  Payment Updates
                </Label>
                <Switch id="payment-notif" defaultChecked />
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <Label htmlFor="email-notif" className="text-sm text-gray-700 cursor-pointer">
                  Email Notifications
                </Label>
                <Switch id="email-notif" />
              </div>
            </div>
          </Card>

          <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
            <h5 className="text-gray-900 mb-4">Quick Stats</h5>
            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 bg-gradient-to-r from-[#2E7D32]/5 to-transparent rounded-xl border-l-4 border-[#2E7D32]">
                <span className="text-sm text-gray-700">Today</span>
                <span className="text-[#2E7D32]">2 new</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gradient-to-r from-[#FFB300]/5 to-transparent rounded-xl border-l-4 border-[#FFB300]">
                <span className="text-sm text-gray-700">This Week</span>
                <span className="text-[#FFB300]">5 new</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gradient-to-r from-[#FF7043]/5 to-transparent rounded-xl border-l-4 border-[#FF7043]">
                <span className="text-sm text-gray-700">This Month</span>
                <span className="text-[#FF7043]">12 total</span>
              </div>
            </div>
          </Card>

          <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm bg-gradient-to-br from-[#2E7D32]/5 to-transparent">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#2E7D32] flex items-center justify-center">
                <Bell className="w-5 h-5 text-white" />
              </div>
              <div>
                <h6 className="text-gray-900">Stay Updated</h6>
                <p className="text-xs text-gray-600 mt-1">Enable notifications to never miss important updates</p>
              </div>
            </div>
            <Button className="w-full rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-sm">
              Enable All
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
