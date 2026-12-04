import type { IncomingEmailRequest, OrderIntakeResponse } from '#lib/types/intake.js';
import type { SupabaseClient } from '@supabase/supabase-js';

export type StoreIntakeResult =
	| { ok: true; intake: OrderIntakeResponse }
	| { ok: false; reason: 'duplicate' | 'failed'; message: string };

const UNIQUE_VIOLATION = '23505';

/**
 * Stores an incoming email with its attachment metadata and the first status entry.
 * Needs the admin client: the intake API has no user session.
 */
export async function storeIncomingEmail(
	supabase: SupabaseClient,
	email: IncomingEmailRequest
): Promise<StoreIntakeResult> {
	const { data: intake, error } = await supabase
		.from('order_intakes')
		.insert({
			message_id: email.messageId,
			sender: email.sender,
			recipient: email.recipient,
			subject: email.subject,
			body: email.body,
			received_at: email.receivedAt
		})
		.select('id, message_id, accepted_at')
		.single();

	if (error) {
		return error.code === UNIQUE_VIOLATION
			? { ok: false, reason: 'duplicate', message: 'This email was already received.' }
			: { ok: false, reason: 'failed', message: error.message };
	}

	const followUps = await Promise.all([
		email.attachments.length > 0
			? supabase.from('attachments').insert(
					email.attachments.map((attachment) => ({
						intake_id: intake.id,
						file_name: attachment.fileName,
						content_type: attachment.contentType,
						size: attachment.size
					}))
				)
			: Promise.resolve({ error: null }),
		supabase.from('status_history').insert({ intake_id: intake.id, status_after: 'new' })
	]);

	const followUpError = followUps.find((result) => result.error)?.error;
	if (followUpError) {
		// No transaction over the REST API: remove the half-stored intake (cascades).
		await supabase.from('order_intakes').delete().eq('id', intake.id);
		return { ok: false, reason: 'failed', message: followUpError.message };
	}

	return {
		ok: true,
		intake: {
			id: intake.id,
			messageId: intake.message_id,
			status: 'new',
			acceptedAt: intake.accepted_at
		}
	};
}
