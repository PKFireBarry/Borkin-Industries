'use client'

import React, { useState } from 'react'
import { Mail, Phone, Send, CheckCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import calico from '../photo/pets/calico-cat-rug.jpg'
import { FeltFrame } from '@/components/felt/frame'
import { FeltSeam } from '@/components/felt/seam'
import { FeltPanel, FeltPatch } from '@/components/felt/stitch'
import { FeltHeading } from '@/components/felt/yarn'

const inputClasses =
  'min-h-12 w-full rounded-2xl border-2 border-[#cdc3ec] bg-white px-4 py-3 text-base text-[var(--felt-ink)] placeholder:text-[#7d76a3] felt-focus focus:border-[var(--felt-purple)] focus:outline-none'

// Contact Form Component
function ContactForm() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
    website: ''
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      const result = await response.json()

      if (response.ok) {
        setIsSubmitted(true)
        setFormData({ name: '', email: '', subject: '', message: '', website: '' })
        toast.success('Message sent successfully! We\'ll get back to you soon.')
      } else {
        toast.error(result.error || 'Failed to send message. Please try again.')
      }
    } catch (error) {
      console.error('Form submission error:', error)
      toast.error('Failed to send message. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isSubmitted) {
    return (
      <div className="text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#a5dfb8] text-[#1d6d41]">
          <CheckCircle aria-hidden="true" className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-2xl sm:text-3xl">Message Sent!</h3>
        <p className="mt-2 text-[var(--felt-ink-soft)]">
          Thank you for reaching out. We&apos;ve received your message and will follow up as soon as we can.
        </p>
        <Button
          variant="feltPrimary"
          size="felt"
          className="mt-6"
          onClick={() => setIsSubmitted(false)}
        >
          Send Another Message
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Spam trap: hidden from people, filled in by scripts. */}
      <input
        type="text"
        name="website"
        value={formData.website}
        onChange={handleChange}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute -left-[9999px] h-px w-px opacity-0"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="name" className="mb-2 block font-semibold text-[var(--felt-ink)]">
            Your Name *
          </label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
            className={inputClasses}
            placeholder="Enter your full name"
          />
        </div>
        <div>
          <label htmlFor="email" className="mb-2 block font-semibold text-[var(--felt-ink)]">
            Email Address *
          </label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
            className={inputClasses}
            placeholder="your.email@example.com"
          />
        </div>
      </div>

      <div>
        <label htmlFor="subject" className="mb-2 block font-semibold text-[var(--felt-ink)]">
          Subject *
        </label>
        <input
          type="text"
          id="subject"
          name="subject"
          value={formData.subject}
          onChange={handleChange}
          required
          className={inputClasses}
          placeholder="What can we help you with?"
        />
      </div>

      <div>
        <label htmlFor="message" className="mb-2 block font-semibold text-[var(--felt-ink)]">
          Message *
        </label>
        <textarea
          id="message"
          name="message"
          value={formData.message}
          onChange={handleChange}
          required
          rows={5}
          className={`${inputClasses} resize-none lg:min-h-[19.5rem]`}
          placeholder="Tell us more about your pet care needs or any questions you have..."
        />
      </div>

      <Button
        type="submit"
        variant="feltPrimary"
        size="felt"
        className="w-full"
        disabled={isSubmitting}
        loading={isSubmitting}
        loadingText="Sending..."
        leftIcon={!isSubmitting ? <Send className="w-5 h-5" /> : undefined}
      >
        Send Message
      </Button>
    </form>
  )
}

export default function ContactComponent() {
  return (
    <section id="contact" aria-labelledby="contact-title" className="relative isolate w-full scroll-mt-20 overflow-hidden bg-[#e3e9ff]">
      <FeltSeam from="#fff4d6" thread="#e0a020" />
      <div className="felt-inner">
        <FeltHeading id="contact-title" title="Contact Us" lead="Ready to give your pets the care they deserve? Let's start the conversation." color="#7a4be0" light="#cdb9fb" />

        <div className="mt-12 grid items-start gap-6 lg:mt-14 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
            <FeltFrame photo={calico} alt="A calico cat stretched out on its back on a patterned rug" felt="#cdb9fb" thread="#7a4be0" tilt={-2} position="50% 0%" className="mb-5 sm:col-span-2 lg:col-span-1" />
            <a href="mailto:borkinindustries@gmail.com" className="felt-focus block rounded-[1.9rem]">
              <FeltPanel felt="#dcebff" thread="#a9cbff" className="flex items-center gap-4 p-6">
                <FeltPatch felt="#a9cbff" thread="#4a72ea"><Mail className="h-6 w-6 text-[#2f55c8]" /></FeltPatch>
                <span className="min-w-0">
                  <span className="block text-[var(--felt-ink-soft)]">Email Us</span>
                  <span className="block break-words text-[1.05rem] font-semibold text-[var(--felt-ink)]">borkinindustries@gmail.com</span>
                </span>
              </FeltPanel>
            </a>
            <a href="tel:+13523403659" className="felt-focus block rounded-[1.9rem]">
              <FeltPanel felt="#e2f6e8" thread="#a5dfb8" className="flex h-full items-center gap-4 p-6">
                <FeltPatch felt="#a5dfb8" thread="#2b8d57"><Phone className="h-6 w-6 text-[#1d6d41]" /></FeltPatch>
                <span>
                  <span className="block text-[var(--felt-ink-soft)]">Call Us</span>
                  <span className="block text-[1.05rem] font-semibold text-[var(--felt-ink)]">352-340-3659</span>
                </span>
              </FeltPanel>
            </a>
          </div>

          <FeltPanel thread="#cdb9fb" className="p-7 sm:p-10">
            <h3 className="mb-6 text-3xl text-[var(--felt-ink)]">Send Us a Message</h3>
            <ContactForm />
          </FeltPanel>
        </div>
      </div>
    </section>
  )
}
