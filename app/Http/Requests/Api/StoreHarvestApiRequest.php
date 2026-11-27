<?php

namespace App\Http\Requests\Api;

use Illuminate\Foundation\Http\FormRequest;

class StoreHarvestApiRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'commodity' => ['required', 'string', 'max:100'],
            'variety' => ['nullable', 'string', 'max:100'],
            'quantity' => ['required', 'integer', 'min:1'],
            'price_per_kg' => ['required', 'integer', 'min:100'],
            'grade' => ['required', 'in:A,B,C'],
            'harvest_date' => ['required', 'date'],
            'ready_date' => ['required', 'date', 'after_or_equal:harvest_date'],
            'description' => ['nullable', 'string'],
            'file' => [
                'nullable',
                'file',
                'max:5120',
                'mimes:jpg,jpeg,png,webp,pdf',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'file.max' => 'Ukuran file maksimal 5 MB.',
            'file.mimes' => 'Tipe file harus berupa gambar (jpg, jpeg, png, webp) atau PDF.',
            'file.uploaded' => 'File gagal diunggah, periksa ukuran file.',
        ];
    }
}
