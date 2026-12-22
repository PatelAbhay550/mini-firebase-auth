"""Generate the original social preview assets. Requires Pillow and Inter or DejaVu fonts."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import os

OUT = Path(__file__).resolve().parent / 'og'
OUT.mkdir(exist_ok=True)
FONT_DIR = Path(os.environ.get('OG_FONT_DIR', '/usr/share/fonts/truetype/artifacts/inter'))
def font(size, bold=False, mono=False):
    if mono:
        return ImageFont.truetype('DejaVuSansMono.ttf', size)
    target = FONT_DIR / ('Inter_700Bold.ttf' if bold else 'Inter_400Regular.ttf')
    return ImageFont.truetype(str(target) if target.exists() else ('DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf'), size)

cards = {
 'home': ('Firebase authentication\nfor React & Next.js', 'Editable authentication components for your project.', 'init'),
 'playground': ('Authentication component\nplayground', 'Customise, preview and export Firebase Auth components.', 'add emailsignin'),
 'docs-getting-started': ('Get started with\nFirebase Authentication', 'Install and configure your first authentication components.', 'init'),
 'docs-next-app': ('Firebase Auth with\nNext.js App Router', 'Set up client authentication and server-side verification.', 'init --framework next-app'),
 'docs-next-pages': ('Firebase Auth with\nNext.js Pages Router', 'Add authentication to your Next.js Pages Router project.', 'init --framework next-pages'),
 'docs-vite': ('Firebase Auth\nfor React + Vite', 'Generate authentication components for React and Vite.', 'init --framework vite'),
 'docs-cli': ('Firebase Auth\nCLI reference', 'Generate editable components from your terminal.', 'list'),
 'docs-troubleshooting': ('Firebase Auth\nTroubleshooting', 'Resolve common setup and authentication errors.', 'add emailsignin --dry-run'),
 'components-emailsignin': ('Email & password\nsign-in', 'Firebase Auth component for React and Next.js.', 'add emailsignin'),
 'components-emailsignup': ('Email & password\nsign-up', 'Editable Firebase account registration form.', 'add emailsignup'),
 'components-googlesignin': ('Sign in\nwith Google', 'Firebase Google sign-in for React and Next.js.', 'add googlesignin'),
 'components-githubsignin': ('Sign in\nwith GitHub', 'Firebase GitHub OAuth for React and Next.js.', 'add githubsignin'),
 'components-phoneauth': ('Phone authentication\n& SMS OTP', 'Firebase phone sign-in for React and Next.js.', 'add phoneauth'),
 'components-forgotpassword': ('Password reset\nby email', 'Generate an editable Firebase password reset form.', 'add forgotpassword'),
 'components-emailverification': ('Email\nverification', 'Send verification emails through Firebase Auth.', 'add emailverification'),
 'components-signout': ('Sign out\nwith Firebase', 'An editable sign-out component for React and Next.js.', 'add signout'),
 'components-authprovider': ('Auth context\n& useAuth hook', 'Track Firebase authentication state throughout your app.', 'add authprovider'),
 'components-protectedroute': ('Protected\nroutes', 'Create a client-side sign-in gate with Firebase Auth.', 'add protectedroute'),
 'components-accountsettings': ('User profile\n& account settings', 'Edit the current user profile with Firebase Auth.', 'add accountsettings'),
}
for slug, (title, description, command) in cards.items():
    image = Image.new('RGB', (1200,630), '#101828')
    d = ImageDraw.Draw(image)
    d.rectangle((0,0,1200,7),fill='#3575ef')
    d.rounded_rectangle((65,55,120,110),radius=15,fill='#1e4fc5')
    d.text((92,82),'m',font=font(38,True),fill='white',anchor='mm')
    d.text((138,82),'mini-firebase-auth',font=font(28,True),fill='#f8fafc',anchor='lm')
    d.text((1135,82),'v2.0',font=font(25),fill='#a8c4ff',anchor='rm')
    d.line((65,135,1135,135),fill='#344054',width=2)
    lines=title.split('\n')
    size=75
    while max(d.textlength(line,font=font(size,True)) for line in lines)>1070:
        size-=1
    for i,line in enumerate(lines):
        d.text((65,175+i*91),line,font=font(size,True),fill='#ffffff' if i==0 else '#8db5ff')
    sz=28
    while d.textlength(description,font=font(sz))>1070: sz-=1
    d.text((67,378),description,font=font(sz),fill='#c6d1e4')
    d.rounded_rectangle((65,455,1135,548),radius=16,fill='#17263e',outline='#3c5273',width=2)
    d.text((91,503),'$',font=font(29,mono=True),fill='#8db5ff',anchor='lm')
    line='npx mini-firebase-auth '+command
    sz=28
    while d.textlength(line,font=font(sz,mono=True))>985: sz-=1
    d.text((128,503),line,font=font(sz,mono=True),fill='#eef4ff',anchor='lm')
    d.text((65,585),'mini-firebase-auth.vercel.app',font=font(20),fill='#a0afc5',anchor='lm')
    image.save(OUT / (slug+'.png'),optimize=True)
