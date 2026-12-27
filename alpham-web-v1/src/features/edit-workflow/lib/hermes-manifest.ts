const MAX_APP_NAME = 35;

export function hermesManifest(workflowName: string): string {
  const name = `Hermes ${workflowName.trim()}`.trim().slice(0, MAX_APP_NAME);
  const manifest = {
    display_information: { name },
    features: {
      app_home: { messages_tab_enabled: true, messages_tab_read_only_enabled: false },
      bot_user: { display_name: name, always_online: true },
    },
    oauth_config: {
      scopes: {
        bot: [
          'chat:write', 'app_mentions:read', 'channels:history', 'channels:read',
          'groups:history', 'im:history', 'im:read', 'im:write',
          'mpim:history', 'mpim:read', 'users:read', 'files:read', 'files:write',
        ],
      },
    },
    settings: {
      event_subscriptions: { bot_events: ['app_mention', 'message.channels', 'message.groups', 'message.im', 'message.mpim'] },
      interactivity: { is_enabled: true },
      socket_mode_enabled: true,
      org_deploy_enabled: false,
      token_rotation_enabled: false,
    },
  };
  return JSON.stringify(manifest, null, 2);
}
