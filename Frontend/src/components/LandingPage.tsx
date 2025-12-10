import { useState } from "react";
import { Camera, ArrowRight, Target, Users, Award, Heart, Zap } from "lucide-react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { LoginModal } from "./modals/LoginModal";
import { RegisterModal } from "./modals/RegisterModal";
import { ContactPage } from "./pages/ContactPage";
import PhotoboothPage from "./photobooth/PhotoboothPage";
import { useAuth } from "../contexts/AuthContext";
import { toast } from "../services/toast";

interface LandingPageProps {
  onLogin: () => void;
}

export function LandingPage({ onLogin }: LandingPageProps) {
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [currentPage, setCurrentPage] = useState<"home" | "contact" | "photobooth">("home");

  const { login, register } = useAuth();

  const handleLogin = async (formData: { email: string; password: string }) => {
    try {
      await login(formData.email, formData.password);
      const userData = JSON.parse(localStorage.getItem("user") || "{}");
      if (userData.name) toast.login.success(userData.name);
      onLogin();
    } catch (err) {
      throw err;
    }
  };

  const handleRegister = async (formData: { name: string; email: string; password: string; password_confirmation: string }) => {
    try {
      await register(formData.name, formData.email, formData.password, formData.password_confirmation);
      onLogin();
    } catch (err) {
      throw err;
    }
  };

  // Shared About data moved to component scope so it can render on the home landing
  const values = [
    {
      icon: Target,
      title: "Our Mission",
      description: "To provide organizations with powerful tools for managing photobooth operations and business processes efficiently."
    },
    {
      icon: Heart,
      title: "Our Vision",
      description: "Creating seamless experiences that empower student organizations to focus on what matters most - their users."
    },
    {
      icon: Award,
      title: "Excellence",
      description: "We strive for excellence in every feature, ensuring reliability and ease of use for all stakeholders."
    }
  ];

  const team = [
    {
      name: "Development Team",
      role: "Engineering & Design",
      description: "Building robust solutions with modern technology"
    },
    {
      name: "ITS Officers",
      role: "Product Management",
      description: "Guiding the product vision and user experience"
    },
    {
      name: "Community",
      role: "Feedback & Testing",
      description: "Helping us improve through valuable insights"
    }
  ];

  const milestones = [
    { year: "2024", event: "Project Conceptualization", description: "Identified the need for integrated management" },
    { year: "2025", event: "System Launch", description: "First version released to the community" },
    { year: "2025", event: "Active Development", description: "Continuous improvements and new features" },
  ];

  const PublicHeader = (
    <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#2E7D32] to-[#1B5E20] flex items-center justify-center">
            <Camera className="w-7 h-7 text-white" />
          </div>
          <div>
            <h3 className="text-[#2E7D32]">ITS Photobooth</h3>
            <p className="text-xs text-gray-500">Management System</p>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-6">
          <button onClick={() => setCurrentPage("home")} className="text-sm text-gray-700 hover:text-[#2E7D32]">Home</button>
          <button onClick={() => setCurrentPage("photobooth")} className="text-sm text-gray-700 hover:text-[#2E7D32]">Photobooth</button>
          <button onClick={() => setCurrentPage("contact")} className="text-sm text-gray-700 hover:text-[#2E7D32]">Contact</button>
        </nav>

        <div className="flex gap-3">
          <Button variant="outline" className="rounded-xl" onClick={() => setShowLoginModal(true)}>Sign In</Button>
          <Button className="rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20]" onClick={() => setShowRegisterModal(true)}>Get Started</Button>
        </div>
      </div>
    </header>
  );

  if (currentPage === "photobooth") {
    return (
      <>
        {PublicHeader}
        <div className="bg-white">
          <PhotoboothPage />
        </div>

        <LoginModal isOpen={showLoginModal} onClose={() => setShowLoginModal(false)} onLogin={handleLogin} onSwitchToRegister={() => { setShowLoginModal(false); setShowRegisterModal(true); }} />
        <RegisterModal isOpen={showRegisterModal} onClose={() => setShowRegisterModal(false)} onRegister={handleRegister} onSwitchToLogin={() => { setShowRegisterModal(false); setShowLoginModal(true); }} />
      </>
    );
  }

  // 'about' state removed; About content is inlined on home.

  if (currentPage === "contact") {
    return (
      <>
        {PublicHeader}
        <ContactPage onNavigateHome={() => setCurrentPage("home")} onOpenLogin={() => setShowLoginModal(true)} />
        <LoginModal isOpen={showLoginModal} onClose={() => setShowLoginModal(false)} onLogin={handleLogin} onSwitchToRegister={() => { setShowLoginModal(false); setShowRegisterModal(true); }} />
        <RegisterModal isOpen={showRegisterModal} onClose={() => setShowRegisterModal(false)} onRegister={handleRegister} onSwitchToLogin={() => { setShowRegisterModal(false); setShowLoginModal(true); }} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {PublicHeader}

      <main className="max-w-7xl mx-auto px-8 py-20">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-block px-4 py-2 bg-[#2E7D32]/10 rounded-full mb-6">
              <span className="text-sm text-[#2E7D32]">✨ Information Technology Society</span>
            </div>
            <h1 className="text-3xl font-semibold text-gray-900 mb-4">Photobooth & Management System</h1>
            <p className="text-lg text-gray-600 mb-8 leading-relaxed">A concise platform to manage photobooth sessions, users, sales, and expenses — built for events and organizations.</p>

            <div className="flex gap-4">
              <Button className="rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] px-6" onClick={() => setShowRegisterModal(true)}>
                Get Started
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              <Button variant="outline" className="rounded-xl px-6" onClick={() => setShowLoginModal(true)}>Sign In</Button>
            </div>
          </div>

          <div className="hidden lg:block">
            <div className="w-full h-64 rounded-2xl bg-gray-50 border border-gray-100 flex items-center justify-center">
              <Camera className="w-12 h-12 text-gray-300" />
            </div>
          </div>
        </div>
      </main>

      {/* About content inlined on the landing page */}
      {/* Values Section */}
      <section className="max-w-7xl mx-auto px-8 py-20">
        <div className="text-center mb-12">
          <h2 className="text-gray-900 mb-4">Our Core Values</h2>
          <p className="text-gray-600 max-w-2xl mx-auto">Principles that guide our development and shape our platform</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {values.map((value, index) => {
            const Icon = value.icon;
            return (
              <Card key={index} className="p-8 rounded-2xl border border-gray-200 hover:shadow-lg transition-all text-center">
                <div className="w-16 h-16 rounded-2xl bg-[#2E7D32]/10 flex items-center justify-center mx-auto mb-4">
                  <Icon className="w-8 h-8 text-[#2E7D32]" />
                </div>
                <h4 className="text-gray-900 mb-3">{value.title}</h4>
                <p className="text-sm text-gray-600 leading-relaxed">{value.description}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Story Section */}
      <section className="bg-white py-20 border-y">
        <div className="max-w-7xl mx-auto px-8">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-gray-900 mb-6">Our Story</h2>
              <div className="space-y-4 text-gray-600 leading-relaxed">
                <p>
                  The Information Technology Society recognized the need for a comprehensive management system that could handle both creative operations like photobooth services and administrative tasks like user management and financial tracking.
                </p>
                <p>
                  What started as a simple idea evolved into a full-featured platform that serves multiple roles within an organization, from admin oversight to user participation.
                </p>
                <p>
                  Today, the ITS Photobooth and Management System represents our commitment to building tools that make organizational management easier, more efficient, and more accessible to everyone.
                </p>
              </div>
            </div>
            <div>
              <Card className="p-8 rounded-2xl border border-gray-200 bg-gradient-to-br from-[#2E7D32]/5 to-[#FFB300]/5">
                <div className="space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-[#2E7D32] flex items-center justify-center flex-shrink-0">
                      <Camera className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h5 className="text-gray-900 mb-1">Photobooth Operations</h5>
                      <p className="text-sm text-gray-600">Professional photo capture and management</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-[#FFB300] flex items-center justify-center flex-shrink-0">
                      <Users className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h5 className="text-gray-900 mb-1">User Management</h5>
                      <p className="text-sm text-gray-600">Complete user directory and tracking</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-[#FF7043] flex items-center justify-center flex-shrink-0">
                      <Zap className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h5 className="text-gray-900 mb-1">Financial Tracking</h5>
                      <p className="text-sm text-gray-600">Sales, inventory, and expense management</p>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Timeline Section */}
      <section className="max-w-7xl mx-auto px-8 py-20">
        <div className="text-center mb-12">
          <h2 className="text-gray-900 mb-4">Our Journey</h2>
          <p className="text-gray-600 max-w-2xl mx-auto">Key milestones in our development and growth</p>
        </div>

        <div className="max-w-3xl mx-auto">
          <div className="space-y-8">
            {milestones.map((milestone, index) => (
              <div key={index} className="flex gap-6">
                <div className="flex-shrink-0 w-20 text-right">
                  <div className="inline-block px-3 py-1 bg-[#2E7D32] text-white rounded-lg text-sm">{milestone.year}</div>
                </div>
                <div className="flex-1">
                  <div className="relative pl-8 pb-8 border-l-2 border-gray-200 last:border-0">
                    <div className="absolute left-0 top-0 w-4 h-4 rounded-full bg-[#2E7D32] -translate-x-[9px]"></div>
                    <h5 className="text-gray-900 mb-2">{milestone.event}</h5>
                    <p className="text-sm text-gray-600">{milestone.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="bg-gray-50 py-20">
        <div className="max-w-7xl mx-auto px-8">
          <div className="text-center mb-12">
            <h2 className="text-gray-900 mb-4">The Team Behind It</h2>
            <p className="text-gray-600 max-w-2xl mx-auto">A collaborative effort to build something meaningful</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {team.map((member, index) => (
              <Card key={index} className="p-6 rounded-2xl border border-gray-200 text-center">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#2E7D32] to-[#1B5E20] flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl text-white">{member.name.charAt(0)}</span>
                </div>
                <h5 className="text-gray-900 mb-1">{member.name}</h5>
                <p className="text-sm text-[#2E7D32] mb-2">{member.role}</p>
                <p className="text-sm text-gray-600">{member.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="max-w-7xl mx-auto px-8 py-20">
        <div className="bg-gradient-to-br from-[#2E7D32] to-[#1B5E20] rounded-3xl p-12 text-center">
          <h2 className="text-white mb-4">Ready to Get Started?</h2>
          <p className="text-white/90 max-w-2xl mx-auto mb-8">Join us in revolutionizing how student organizations manage their operations</p>
          <Button
            onClick={() => setShowLoginModal(true)}
            className="rounded-xl px-8 bg-white text-[#2E7D32] hover:bg-gray-100"
            size="lg"
          >
            Sign In Now
          </Button>
        </div>
      </section>

      <LoginModal isOpen={showLoginModal} onClose={() => setShowLoginModal(false)} onLogin={handleLogin} onSwitchToRegister={() => { setShowLoginModal(false); setShowRegisterModal(true); }} />
      <RegisterModal isOpen={showRegisterModal} onClose={() => setShowRegisterModal(false)} onRegister={handleRegister} onSwitchToLogin={() => { setShowRegisterModal(false); setShowLoginModal(true); }} />
    </div>
  );
}
