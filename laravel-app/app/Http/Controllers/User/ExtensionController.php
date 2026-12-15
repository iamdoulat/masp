<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\Extension;
use Inertia\Inertia;

class ExtensionController extends Controller
{
    public function index()
    {
        $extension = Extension::where('is_active', true)->orderByDesc('created_at')->first();
        return Inertia::render('User/Extension', [
            'extension' => $extension ? [
                'version' => $extension->version,
                'description' => $extension->description,
                'created_at' => $extension->created_at,
            ] : null
        ]);
    }

    public function download()
    {
        $ext = Extension::where('is_active', true)->orderByDesc('created_at')->first();
        if (!$ext)
            return back()->withErrors(['error' => 'No extension found']);

        $path = storage_path('app/public/extensions/' . $ext->filename);
        if (!file_exists($path))
            return back()->withErrors(['error' => 'File not found']);

        return response()->download($path, 'masp-extension.zip');
    }
}
