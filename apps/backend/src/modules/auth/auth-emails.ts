import type { Mail } from '../../services/mailer.js';

/**
 * Tokens travel in the URL fragment: browsers never send it to servers, so it stays out of
 * access logs and Referer headers.
 */
export function createAuthEmails(appOrigin: string) {
  const signature = '\n\nATC-Learning\nPlateforme de révision indépendante';
  return {
    verification: (to: string, token: string): Mail => ({
      to,
      subject: 'Confirmez votre adresse e-mail',
      text: `Bonjour,\n\nPour activer votre compte ATC-Learning, ouvrez ce lien et saisissez le mot de passe choisi lors de l’inscription :\n\n${appOrigin}/verification-email#token=${token}\n\nCe lien est valable 24 heures. Si vous n’avez pas créé de compte, ignorez ce message.${signature}`,
    }),
    accountExists: (to: string): Mail => ({
      to,
      subject: 'Vous avez déjà un compte',
      text: `Bonjour,\n\nUne inscription à ATC-Learning a été demandée avec cette adresse, mais un compte existe déjà. Vous pouvez vous connecter ou réinitialiser votre mot de passe :\n\n${appOrigin}/connexion\n\nSi vous n’êtes pas à l’origine de cette demande, ignorez ce message.${signature}`,
    }),
    passwordReset: (to: string, token: string): Mail => ({
      to,
      subject: 'Réinitialisation de votre mot de passe',
      text: `Bonjour,\n\nPour choisir un nouveau mot de passe, ouvrez ce lien :\n\n${appOrigin}/reinitialisation#token=${token}\n\nCe lien est valable 1 heure. Votre code de vérification en deux étapes restera nécessaire. Si vous n’avez rien demandé, ignorez ce message.${signature}`,
    }),
    securityNotice: (to: string, event: 'password' | 'recovery-code' | 'new-codes'): Mail => ({
      to,
      subject: 'Alerte de sécurité',
      text: `Bonjour,\n\n${
        {
          password: 'Le mot de passe de votre compte ATC-Learning vient d’être modifié.',
          'recovery-code':
            'Un code de récupération vient d’être utilisé pour se connecter à votre compte ATC-Learning.',
          'new-codes':
            'De nouveaux codes de récupération viennent d’être générés. Les anciens ne fonctionnent plus.',
        }[event]
      }\n\nSi ce n’était pas vous, réinitialisez votre mot de passe immédiatement :\n\n${appOrigin}/mot-de-passe-oublie${signature}`,
    }),
  };
}
