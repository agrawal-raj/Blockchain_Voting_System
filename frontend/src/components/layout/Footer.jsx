
export default function Footer() {
    return (
        <footer className="mt-auto border-t border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-500 sm:px-6 sm:text-sm">
            © {new Date().getFullYear()} Blockchain Voting System. All rights reserved.
        </footer>
    );
}
