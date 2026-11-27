<?php

namespace App\Modules\Harvest\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use App\Models\User;

class Harvest extends Model
{
    use HasFactory;

    protected $fillable = [
        'farmer_id',
        'commodity',
        'variety',
        'quantity',
        'price_per_kg',
        'grade',
        'marketing_channel',
        'harvest_date',
        'ready_date',
        'photo_path',
        'file_name',
        'description',
        'status',
    ];

    protected $hidden = [
        'photo_path',
    ];

    protected $appends = [
        'file_url',
    ];

    protected function casts(): array
    {
        return [
            'harvest_date' => 'date',
            'ready_date' => 'date',
            'quantity' => 'integer',
            'price_per_kg' => 'integer',
        ];
    }

    public function farmer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'farmer_id');
    }

    protected function fileUrl(): Attribute
    {
        return Attribute::get(
            fn (): ?string => $this->photo_path
                ? url("/api/harvests/{$this->id}/file")
                : null
        );
    }

    public static function determineMarketingChannel(string $grade): string
    {
        return match ($grade) {
            'A' => 'Pasar Normal (Supermarket, Hotel, Restoran)',
            'B' => 'Pasar Alternatif (UMKM, Rumah Makan, Katering)',
            'C' => 'Jalur Pengolahan (Industri Olahan Makanan)',
            default => 'Pasar Normal',
        };
    }
}
