'use client'

import { Button } from '@/components/ui/button'
import { Dialog, DialogFooter } from '@/components/ui/dialog'
import { ModalHeader } from '../../components/modal-header'
import { ModalShell } from '../../components/modal-shell'

/** Declining can't be taken back, so one tap on a gig card shouldn't do it. */
export function DeclineDialog({ open, busy, onClose, onConfirm }: { open: boolean; busy: boolean; onClose: () => void; onConfirm: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <ModalShell maxWidth="lg" aria-labelledby="declineGigTitle">
        <div className="flex h-full min-h-0 flex-col">
          <ModalHeader
            eyebrow="Decline request"
            title="Decline this booking?"
            description="The pet owner will be told you can't take it."
            titleId="declineGigTitle"
            onClose={onClose}
            closeAriaLabel="Close decline confirmation"
          />
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-6">
            <p className="text-sm text-slate-700">The pet owner will be told you can&apos;t take this booking. This can&apos;t be undone.</p>
          </div>
          <DialogFooter className="border-t border-slate-200 bg-white/95 px-4 py-4 sm:px-6 sm:py-5">
            <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={onClose}>Keep request</Button>
              <Button variant="destructive" disabled={busy} onClick={onConfirm}>{busy ? 'Declining...' : 'Yes, decline'}</Button>
            </div>
          </DialogFooter>
        </div>
      </ModalShell>
    </Dialog>
  )
}
