import { Mail, MapPin, Phone, MessageSquare, Clock, Send } from "lucide-react";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { useState } from "react";

interface ContactPageProps {
  onNavigateHome: () => void;
  onOpenLogin: () => void;
}

export function ContactPage({ onNavigateHome, onOpenLogin }: ContactPageProps) {
  const [formSubmitted, setFormSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormSubmitted(true);
    setTimeout(() => setFormSubmitted(false), 3000);
  };

  const contactInfo = [
    {
      icon: Mail,
      title: "Email Us",
      details: "support@its.edu",
      subdetails: "We'll respond within 24 hours",
      color: "#2E7D32"
    },
    {
      icon: Phone,
      title: "Call Us",
      details: "+63 912 345 6789",
      subdetails: "Mon-Fri, 9AM-5PM",
      color: "#FFB300"
    },
    {
      icon: MapPin,
      title: "Visit Us",
      details: "ITS Office, Main Campus",
      subdetails: "University Building, Room 301",
      color: "#FF7043"
    },
    {
      icon: Clock,
      title: "Office Hours",
      details: "Monday - Friday",
      subdetails: "9:00 AM - 5:00 PM",
      color: "#2E7D32"
    }
  ];

  const faqs = [
    {
      question: "How do I register for an account?",
      answer: "Click the 'Get Started' button and fill out the registration form. Your account will be activated within 24 hours."
    },
    {
      question: "What roles are available?",
      answer: "We have four roles: Admin (full access), Treasurer (financial management), Secretary (user management & files), and Member (basic access)."
    },
    {
      question: "Is the system free to use?",
      answer: "Yes! The ITS Photobooth and Management System is free for all registered users of the organization."
    },
    {
      question: "How do I book a photobooth session?",
      answer: "Users can access the photobooth feature from their dashboard after logging in. Contact an admin for session scheduling."
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#2E7D32]/5 via-white to-[#FFB300]/5">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-[#2E7D32] to-[#1B5E20] text-white py-20">
        <div className="max-w-7xl mx-auto px-8">
          <div className="max-w-3xl">
            <div className="inline-block px-4 py-2 bg-white/20 backdrop-blur-sm rounded-full mb-6">
              <span className="text-sm">Contact Us</span>
            </div>
            <h1 className="text-white mb-6">
              Let's Talk About Your Needs
            </h1>
            <p className="text-lg text-white/90 mb-8 leading-relaxed">
              Have questions about the ITS Photobooth and Management System? We're here to help. Reach out to us and we'll get back to you as soon as possible.
            </p>
            <div className="flex gap-4">
              <Button 
                onClick={onOpenLogin}
                className="rounded-xl px-6 bg-white text-[#2E7D32] hover:bg-gray-100"
                size="lg"
              >
                Sign In
              </Button>
              <Button 
                onClick={onNavigateHome}
                variant="outline" 
                className="rounded-xl px-6 border-white text-white hover:bg-white/10"
                size="lg"
              >
                Back to Home
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Info Cards */}
      <section className="max-w-7xl mx-auto px-8 py-20">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-20">
          {contactInfo.map((info, index) => {
            const Icon = info.icon;
            return (
              <Card key={index} className="p-6 rounded-2xl border border-gray-200 hover:shadow-lg transition-all text-center">
                <div 
                  className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4"
                  style={{ backgroundColor: `${info.color}15` }}
                >
                  <Icon className="w-6 h-6" style={{ color: info.color }} />
                </div>
                <h5 className="text-gray-900 mb-2">{info.title}</h5>
                <p className="text-sm text-gray-900 mb-1">{info.details}</p>
                <p className="text-xs text-gray-500">{info.subdetails}</p>
              </Card>
            );
          })}
        </div>

        {/* Contact Form and Map */}
        <div className="grid md:grid-cols-2 gap-12">
          {/* Contact Form */}
          <div>
            <h2 className="text-gray-900 mb-4">Send Us a Message</h2>
            <p className="text-gray-600 mb-8">
              Fill out the form below and we'll get back to you within 24 hours.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">Full Name</Label>
                <Input 
                  id="name" 
                  type="text" 
                  placeholder="Juan Dela Cruz" 
                  className="rounded-xl mt-2"
                  required
                />
              </div>
              <div>
                <Label htmlFor="email">Email Address</Label>
                <Input 
                  id="email" 
                  type="email" 
                  placeholder="your.email@its.edu" 
                  className="rounded-xl mt-2"
                  required
                />
              </div>
              <div>
                <Label htmlFor="subject">Subject</Label>
                <Input 
                  id="subject" 
                  type="text" 
                  placeholder="How can we help you?" 
                  className="rounded-xl mt-2"
                  required
                />
              </div>
              <div>
                <Label htmlFor="message">Message</Label>
                <Textarea 
                  id="message" 
                  placeholder="Tell us more about your inquiry..." 
                  className="rounded-xl mt-2 min-h-[120px]"
                  required
                />
              </div>
              <Button 
                type="submit"
                className="w-full rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20]"
                size="lg"
                disabled={formSubmitted}
              >
                {formSubmitted ? (
                  <>Message Sent!</>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Send Message
                  </>
                )}
              </Button>
            </form>

            {formSubmitted && (
              <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-xl">
                <p className="text-sm text-green-800">
                  Thank you for reaching out! We'll get back to you soon.
                </p>
              </div>
            )}
          </div>

          {/* Additional Info */}
          <div>
            <h2 className="text-gray-900 mb-4">Frequently Asked Questions</h2>
            <p className="text-gray-600 mb-8">
              Quick answers to common questions about our system.
            </p>

            <div className="space-y-4">
              {faqs.map((faq, index) => (
                <Card key={index} className="p-6 rounded-2xl border border-gray-200">
                  <div className="flex gap-3">
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 rounded-lg bg-[#2E7D32]/10 flex items-center justify-center">
                        <MessageSquare className="w-4 h-4 text-[#2E7D32]" />
                      </div>
                    </div>
                    <div>
                      <h6 className="text-gray-900 mb-2">{faq.question}</h6>
                      <p className="text-sm text-gray-600">{faq.answer}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            <Card className="mt-6 p-6 rounded-2xl border border-gray-200 bg-gradient-to-br from-[#2E7D32]/5 to-transparent">
              <h6 className="text-gray-900 mb-2">Need More Help?</h6>
              <p className="text-sm text-gray-600 mb-4">
                Check out our documentation or contact us directly for technical support.
              </p>
              <div className="flex gap-3">
                <Button 
                  variant="outline" 
                  className="rounded-xl text-sm"
                  size="sm"
                >
                  Documentation
                </Button>
                <Button 
                  className="rounded-xl text-sm bg-[#2E7D32] hover:bg-[#1B5E20]"
                  size="sm"
                >
                  Live Chat
                </Button>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Map Section (Placeholder) */}
      <section className="bg-gray-100 py-20">
        <div className="max-w-7xl mx-auto px-8">
          <div className="text-center mb-8">
            <h2 className="text-gray-900 mb-4">Find Us Here</h2>
            <p className="text-gray-600">
              Visit our office during business hours for in-person assistance
            </p>
          </div>
          <Card className="rounded-2xl overflow-hidden border border-gray-200">
            <div className="h-96 bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center">
              <div className="text-center">
                <MapPin className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">Interactive map coming soon</p>
                <p className="text-sm text-gray-400 mt-2">ITS Office, Main Campus - University Building, Room 301</p>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* CTA Section */}
      <section className="max-w-7xl mx-auto px-8 py-20">
        <div className="bg-gradient-to-br from-[#2E7D32] to-[#1B5E20] rounded-3xl p-12 text-center">
          <h2 className="text-white mb-4">Ready to Experience It?</h2>
          <p className="text-white/90 max-w-2xl mx-auto mb-8">
            Sign in to explore all the features of the ITS Photobooth and Management System
          </p>
          <Button 
            onClick={onOpenLogin}
            className="rounded-xl px-8 bg-white text-[#2E7D32] hover:bg-gray-100"
            size="lg"
          >
            Sign In Now
          </Button>
        </div>
      </section>
    </div>
  );
}
