import Razorpay from 'razorpay';

export function createRazorpayClient(): Razorpay {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;

  if (!key_id || !key_secret) {
    console.error(
      'Error: RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET environment variables are required.\n' +
      'Get your API keys from https://dashboard.razorpay.com/app/keys'
    );
    process.exit(1);
  }

  return new Razorpay({ key_id, key_secret });
}
