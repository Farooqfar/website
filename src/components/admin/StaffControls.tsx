"use client";

import { useState } from "react";
import { buttonStyles } from "@/components/admin/AdminUI";
import { Field, SelectInput, useAdminAction } from "@/components/admin/AdminForm";
import Dialog from "@/components/ui/Dialog";
import Icon from "@/components/ui/Icon";
import type { StaffAction } from "@/lib/forms/admin-schemas";
import { toast } from "@/lib/ui/toast";
import { type StaffRole, staffRoleLabels } from "@/lib/store/types";

type Result = { ok: true; devLink?: string };
const roleOptions = (Object.keys(staffRoleLabels) as StaffRole[]).map((r) => ({ value: r, label: staffRoleLabels[r] }));
const useStaff = () => useAdminAction<StaffAction, Result>("POST", "/api/admin/staff");

const linkStyle = "text-xs font-medium text-navy underline decoration-[#9aa6b6] underline-offset-[3px] hover:decoration-navy disabled:opacity-50";

// Email isn't connected yet, so in development the API hands the invite link
// back and we show it here to copy
function InviteLink({ link, name, onClose }: { link: string | null; name: string; onClose: () => void }) {
  return (
    <Dialog open={!!link} onClose={onClose} title={`Invite link for ${name}`} description="Email isn't connected yet. Send them this link yourself. It works once and runs out in 7 days." className="text-left">
      <div className="grid gap-4">
        <p className="border border-[#e2e6ec] bg-[#fafbfc] px-3 py-2.5 font-mono text-xs/5 break-all text-ink">{link}</p>
        <div className="flex justify-end gap-2.5">
          <button type="button" onClick={onClose} className={buttonStyles.secondary}>
            Done
          </button>
          <button
            type="button"
            onClick={() => {
              if (link) void navigator.clipboard.writeText(link).then(() => toast.success("Invite link copied"));
            }}
            className={buttonStyles.primary}
          >
            <Icon name="copy" size={16} />
            Copy link
          </button>
        </div>
      </div>
    </Dialog>
  );
}

export function InviteStaffButton() {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState({ name: "", email: "", role: "order_manager" as StaffRole });
  const [link, setLink] = useState<string | null>(null);
  const act = useStaff();
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={buttonStyles.primary}>
        <Icon name="plus" size={16} />
        Invite staff
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Invite staff" description="They get a link to set a password. Their role decides what they can see and change.">
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            act.run(
              { action: "invite", ...values },
              {
                onSuccess: (r) => {
                  toast.success(`Invite created for ${values.name}`);
                  setOpen(false);
                  if (r.devLink) setLink(r.devLink);
                  else setValues({ name: "", email: "", role: values.role });
                },
              },
            );
          }}
        >
          <Field label="Name" value={values.name} onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))} error={act.errors.name?.[0]} autoComplete="off" required />
          <Field label="Work email" type="email" value={values.email} onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))} error={act.errors.email?.[0]} autoComplete="off" required />
          <SelectInput label="Role" value={values.role} onChange={(e) => setValues((v) => ({ ...v, role: e.target.value as StaffRole }))} options={roleOptions} error={act.errors.role?.[0]} />
          <div className="flex justify-end gap-2.5 pt-1">
            <button type="button" onClick={() => setOpen(false)} className={buttonStyles.secondary}>
              Cancel
            </button>
            <button type="submit" disabled={act.isPending} className={buttonStyles.primary}>
              {act.isPending ? "Sending…" : "Send invite"}
            </button>
          </div>
        </form>
      </Dialog>
      <InviteLink
        link={link}
        name={values.name}
        onClose={() => {
          setLink(null);
          setValues((v) => ({ name: "", email: "", role: v.role }));
        }}
      />
    </>
  );
}

export function StaffRowActions({ member, self }: { member: { id: string; name: string; role: StaffRole; invited: boolean }; self: boolean }) {
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState(member.role);
  const [confirm, setConfirm] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const act = useStaff();

  if (self) return <span className="text-xs text-muted">You</span>;

  return (
    <span className="inline-flex items-center gap-4">
      {member.invited && (
        <button
          type="button"
          disabled={act.isPending}
          className={linkStyle}
          onClick={() =>
            act.run(
              { action: "resend", id: member.id },
              {
                onSuccess: (r) => {
                  toast.success(`New invite link created for ${member.name}`);
                  if (r.devLink) setLink(r.devLink);
                },
              },
            )
          }
        >
          Resend
        </button>
      )}
      <button
        type="button"
        className={linkStyle}
        onClick={() => {
          setRole(member.role);
          setConfirm(false);
          setOpen(true);
        }}
      >
        Edit
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={member.name} description="Change their role, or take away their access to the admin." className="text-left">
        <div className="grid gap-5 text-left">
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              act.run({ action: "role", id: member.id, role }, { onSuccess: () => (toast.success(`${member.name} is now ${staffRoleLabels[role]}`), setOpen(false)) });
            }}
          >
            <SelectInput label="Role" value={role} onChange={(e) => setRole(e.target.value as StaffRole)} options={roleOptions} error={act.errors.role?.[0]} />
            <div className="flex justify-end">
              <button type="submit" disabled={act.isPending || role === member.role} className={buttonStyles.primary}>
                Save role
              </button>
            </div>
          </form>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eef1f5] pt-4">
            <p className="text-xs/5 text-muted">{member.invited ? "Cancel the invite so the link stops working." : "They are signed out at once and can't sign in again."}</p>
            {confirm ? (
              <span className="flex gap-2">
                <button type="button" onClick={() => setConfirm(false)} className={buttonStyles.secondary}>
                  Keep
                </button>
                <button
                  type="button"
                  disabled={act.isPending}
                  onClick={() => act.run({ action: "remove", id: member.id }, { onSuccess: () => (toast.success(member.invited ? `Invite for ${member.name} cancelled` : `${member.name} no longer has admin access`), setOpen(false)) })}
                  className={buttonStyles.danger}
                >
                  {member.invited ? "Confirm cancel" : "Confirm remove"}
                </button>
              </span>
            ) : (
              <button type="button" onClick={() => setConfirm(true)} className={buttonStyles.danger}>
                {member.invited ? "Cancel invite" : "Remove access"}
              </button>
            )}
          </div>
        </div>
      </Dialog>
      <InviteLink link={link} name={member.name} onClose={() => setLink(null)} />
    </span>
  );
}
