<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Extension;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;

class ExtensionController extends Controller
{
    public function index()
    {
        $extensions = Extension::orderByDesc('created_at')->get();
        return Inertia::render('Admin/Extension', ['extensions' => $extensions]);
    }

    public function upload(Request $request)
    {
        $request->validate([
            'extension' => 'required|file|mimes:zip|max:20480',
            'version' => 'nullable|string|max:30',
            'description' => 'nullable|string|max:1000',
        ]);

        $file = $request->file('extension');
        $filename = 'extension-' . time() . '.zip';
        $file->storeAs('extensions', $filename, 'public');

        // Deactivate previous
        Extension::where('is_active', true)->update(['is_active' => false]);

        Extension::create([
            'filename' => $filename,
            'version' => $request->version ?? '1.0.0',
            'description' => $request->description ?? '',
            'is_active' => true,
        ]);

        Cache::forget('masm_landing_data');
        return back()->with('success', 'Extension uploaded');
    }

    public function download()
    {
        $ext = Extension::where('is_active', true)->orderByDesc('created_at')->first();
        if (!$ext)
            return back()->withErrors(['error' => 'No extension found']);

        $path = storage_path('app/public/extensions/' . $ext->filename);
        if (!file_exists($path))
            return back()->withErrors(['error' => 'File not found']);

        return response()->download($path, 'extension.zip');
    }

    public function destroy(Extension $extension)
    {
        $wasActive = $extension->is_active;
        $filePath = storage_path('app/public/extensions/' . $extension->filename);

        // Delete file from storage
        if (file_exists($filePath)) {
            unlink($filePath);
        }

        $extension->delete();
        Cache::forget('masm_landing_data');

        // If deleted extension was active, activate the most recent remaining one
        if ($wasActive) {
            $latest = Extension::orderByDesc('created_at')->first();
            if ($latest) {
                $latest->update(['is_active' => true]);
            }
        }

        return back()->with('success', 'Extension deleted successfully');
    }
}
