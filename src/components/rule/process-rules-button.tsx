import { AddRounded, DeleteRounded, AppsRounded } from '@mui/icons-material'
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  MenuItem,
  Select,
  TextField,
  Typography,
} from '@mui/material'
import { useLockFn } from 'ahooks'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useVerge } from '@/hooks/use-verge'
import { useProxiesData } from '@/providers/app-data-context'
import type { IVergeProcessRule_Serialize } from '@/services/bindings'
import { showNotice } from '@/services/notice-service'

const newUid = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

/**
 * Per-application routing, rendered as `PROCESS-NAME` rules ahead of the profile.
 *
 * macOS reports a bundle identifier rather than an executable name, so the process
 * field holds whatever the Core resolved for a connection: `com.apple.Safari` for a
 * bundled app, `curl` for a CLI binary.
 */
export const ProcessRulesButton = () => {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const { verge, patchVerge } = useVerge()
  const { proxyView } = useProxiesData()

  const rules = useMemo<IVergeProcessRule_Serialize[]>(
    () => verge?.process_rules ?? [],
    [verge?.process_rules],
  )

  // Policy options come from the selector groups the Core already knows about.
  const policies = useMemo(
    () =>
      (proxyView?.groups ?? [])
        .filter((group) => group.type === 'Selector')
        .map((group) => group.name),
    [proxyView?.groups],
  )

  const save = useLockFn(async (next: IVergeProcessRule_Serialize[]) => {
    try {
      await patchVerge({ process_rules: next })
    } catch (error) {
      showNotice('error', String(error))
    }
  })

  const setField = (
    uid: string,
    patch: Partial<IVergeProcessRule_Serialize>,
  ) => {
    void save(
      rules.map((rule) => (rule.uid === uid ? { ...rule, ...patch } : rule)),
    )
  }

  const remove = (uid: string) => {
    void save(rules.filter((rule) => rule.uid !== uid))
  }

  const add = () => {
    void save([
      ...rules,
      { uid: newUid(), process: '', policy: policies[0] ?? '' },
    ])
  }

  return (
    <>
      <Button
        variant="outlined"
        size="small"
        startIcon={<AppsRounded />}
        onClick={() => setOpen(true)}
      >
        {t('rules.page.processRules.trigger')}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>{t('rules.page.processRules.dialogTitle')}</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {t('rules.page.processRules.hint')}
          </Typography>
          {policies.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {t('rules.page.processRules.noPolicies')}
            </Typography>
          ) : null}
          {rules.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              {t('rules.page.processRules.empty')}
            </Typography>
          ) : (
            <List dense disablePadding>
              {rules.map((rule) => (
                <ListItem
                  key={rule.uid}
                  secondaryAction={
                    <IconButton
                      edge="end"
                      onClick={() => rule.uid && remove(rule.uid)}
                      aria-label={t('rules.page.processRules.remove')}
                    >
                      <DeleteRounded fontSize="small" />
                    </IconButton>
                  }
                >
                  <Box sx={{ display: 'flex', gap: 1, width: '100%', pr: 6 }}>
                    <TextField
                      size="small"
                      defaultValue={rule.process ?? ''}
                      placeholder={t(
                        'rules.page.processRules.processPlaceholder',
                      )}
                      onBlur={(e) => {
                        if (rule.uid && e.target.value !== rule.process) {
                          setField(rule.uid, { process: e.target.value })
                        }
                      }}
                      sx={{ flex: 1 }}
                    />
                    <Select
                      size="small"
                      value={rule.policy ?? ''}
                      onChange={(e) =>
                        rule.uid &&
                        setField(rule.uid, { policy: e.target.value })
                      }
                      sx={{ minWidth: 140 }}
                    >
                      {policies.map((name) => (
                        <MenuItem key={name} value={name}>
                          {name}
                        </MenuItem>
                      ))}
                    </Select>
                  </Box>
                </ListItem>
              ))}
            </List>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            startIcon={<AddRounded />}
            onClick={add}
            // Without a policy group there is nothing to route a rule to; rendering
            // would drop the entry, so the user would only see it disappear.
            disabled={policies.length === 0}
          >
            {t('rules.page.processRules.add')}
          </Button>
          <Button onClick={() => setOpen(false)}>
            {t('rules.page.processRules.close')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
