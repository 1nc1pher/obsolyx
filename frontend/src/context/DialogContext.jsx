import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import './DialogContext.css'

const DialogContext = createContext({
  confirmDialog: async () => false,
  promptDialog: async () => null,
  alertDialog: async () => {}
})

export function DialogProvider({ children }) {
  const [dialog, setDialog] = useState(null)
  const inputRef = useRef(null)

  const openDialog = useCallback((type, message, options = {}) => {
    return new Promise((resolve) => {
      setDialog({
        type,
        title: options.title || (type === 'confirm' ? 'Please Confirm' : type === 'prompt' ? 'Input Required' : 'Message'),
        message: String(message || ''),
        defaultValue: options.defaultValue || '',
        confirmText: options.confirmText || 'OK',
        cancelText: options.cancelText || 'Cancel',
        resolve
      })
    })
  }, [])

  const alertDialog = useCallback((message, options = {}) => openDialog('alert', message, options), [openDialog])
  const confirmDialog = useCallback((message, options = {}) => openDialog('confirm', message, options), [openDialog])
  const promptDialog = useCallback((message, defaultValue = '', options = {}) => openDialog('prompt', message, { ...options, defaultValue }), [openDialog])

  useEffect(() => {
    const originalAlert = window.alert
    window.alert = (message) => {
      alertDialog(message)
    }

    return () => {
      window.alert = originalAlert
    }
  }, [alertDialog])

  useEffect(() => {
    if (dialog?.type === 'prompt' && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [dialog])

  const closeDialog = (value) => {
    if (dialog?.resolve) {
      dialog.resolve(value)
    }
    setDialog(null)
  }

  const onPromptEnter = (e) => {
    if (e.key === 'Enter') {
      closeDialog(inputRef.current?.value || '')
    }
  }

  return (
    <DialogContext.Provider value={{ alertDialog, confirmDialog, promptDialog }}>
      {children}

      {dialog && (
        <div className="app-dialog-overlay" role="dialog" aria-modal="true">
          <div className="app-dialog-card">
            <div className="app-dialog-body">
              <h3 className="app-dialog-title">{dialog.title}</h3>
              <p className="app-dialog-message">{dialog.message}</p>
              {dialog.type === 'prompt' && (
                <input
                  ref={inputRef}
                  type="text"
                  className="app-dialog-input"
                  defaultValue={dialog.defaultValue}
                  onKeyDown={onPromptEnter}
                />
              )}
            </div>
            <div className="app-dialog-actions">
              {dialog.type === 'confirm' && (
                <button type="button" className="app-dialog-btn secondary" onClick={() => closeDialog(false)}>
                  {dialog.cancelText}
                </button>
              )}
              {dialog.type === 'prompt' && (
                <button type="button" className="app-dialog-btn secondary" onClick={() => closeDialog(null)}>
                  {dialog.cancelText}
                </button>
              )}
              <button
                type="button"
                className="app-dialog-btn primary"
                onClick={() => {
                  if (dialog.type === 'confirm') return closeDialog(true)
                  if (dialog.type === 'prompt') return closeDialog(inputRef.current?.value || '')
                  return closeDialog(undefined)
                }}
              >
                {dialog.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </DialogContext.Provider>
  )
}

export function useDialog() {
  return useContext(DialogContext)
}
